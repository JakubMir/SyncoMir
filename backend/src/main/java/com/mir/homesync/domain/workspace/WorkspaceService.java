package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.group.WorkspaceGroupService;
import com.mir.homesync.domain.shopitem.ShopItemRepository;
import com.mir.homesync.domain.task.TaskRepository;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserService;
import com.mir.homesync.domain.workspace.dto.WorkspaceMemberResponse;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceResponse;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateRequest;
import com.mir.homesync.events.UserInvitedEvent;
import com.mir.homesync.events.workspace.*;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.helpers.EmailNormalizer;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkspaceService {
    private final WorkspaceRepository repository;
    private final WorkspaceAccessGuard accessGuard;
    private final TaskRepository taskRepository;
    private final ShopItemRepository shopItemRepository;
    private final UserService userService;
    private final WorkspaceInviteService inviteService;
    private final WorkspaceGroupService workspaceGroupService;
    private final ApplicationEventPublisher eventPublisher;

    public WorkspaceService(
            WorkspaceRepository workspaceRepository,
            WorkspaceAccessGuard accessGuard,
            UserService userService,
            TaskRepository taskRepository,
            ShopItemRepository shopItemRepository,
            WorkspaceInviteService inviteService,
            WorkspaceGroupService workspaceGroupService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.repository = workspaceRepository;
        this.accessGuard = accessGuard;
        this.userService = userService;
        this.taskRepository = taskRepository;
        this.shopItemRepository = shopItemRepository;
        this.inviteService = inviteService;
        this.workspaceGroupService = workspaceGroupService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public Workspace createWorkspace(WorkspaceRequest workspaceRequest, UUID currentUserId) {
        User owner = userService.getById(currentUserId)
                .orElseThrow(NotFoundException::new);

        Workspace workspace = new Workspace(workspaceRequest.getName(), owner);
        workspace.setIcon(workspaceRequest.getIcon());
        workspace.setColor(workspaceRequest.getColor());

        return repository.save(workspace);
    }

    @Transactional(readOnly = true)
    public Workspace getWorkspaceForMember(UUID workspaceId, UUID currentUserId) {
        return accessGuard.getWorkspaceForMember(workspaceId, currentUserId);
    }

    @Transactional(readOnly = true)
    public List<Workspace> getWorkspacesByMember(UUID currentUserId) {
        return repository.findAllByMembers_IdOrderByCreatedAtDesc(currentUserId);
    }

    @Transactional(readOnly = true)
    public Set<User> getWorkspaceMembers(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = getWorkspaceForMember(workspaceId, currentUserId);
        return workspace.getMembers();
    }

    @Transactional
    public void addMembers(UUID workspaceId, List<String> emails, UUID currentUserId) {
        Workspace workspace = repository.findByIdWithMembers(workspaceId).orElseThrow(NotFoundException::new);
        accessGuard.requireOwner(workspace, currentUserId);

        String ownerEmail = EmailNormalizer.normalize(workspace.getOwner().getEmail());
        Set<String> existingMembersEmails = workspace.getMembers().stream()
                .map(user -> EmailNormalizer.normalize(user.getEmail()))
                .collect(Collectors.toSet());

        // Can't add owner and existing members again; normalize and deduplicate input emails
        List<String> emailsToProcess = EmailNormalizer.normalizeDistinct(emails).stream()
                .filter(email -> !email.equals(ownerEmail))
                .filter(email -> !existingMembersEmails.contains(email))
                .toList();

        if (emailsToProcess.isEmpty()) {
            return;
        }

        List<User> existingUsers = userService.getUsersByEmails(emailsToProcess);

        if (!existingUsers.isEmpty()) {
            for (User user : existingUsers) {
                workspace.addMember(user);
                eventPublisher.publishEvent(new UserInvitedEvent(user.getEmail(), workspace.getName(), null, false));
            }
            List<WorkspaceMemberResponse> addedMembersResponse = existingUsers.stream()
                    .map(WorkspaceMemberResponse::new)
                    .toList();
            eventPublisher.publishEvent(new WorkspaceMembersAddedEvent(this, workspaceId, addedMembersResponse));
        }

        Set<String> existingEmails = existingUsers.stream()
                .map(user -> EmailNormalizer.normalize(user.getEmail()))
                .collect(Collectors.toSet());
        List<String> newEmailsToInvite = emailsToProcess.stream()
                .filter(email -> !existingEmails.contains(email))
                .toList();

        inviteService.createInvites(workspace, newEmailsToInvite);
        repository.save(workspace);
    }

    @Transactional
    public void removeMembers(UUID workspaceId, List<String> emails, User currentUser) {
        Workspace workspace = repository.findByIdWithMembers(workspaceId).orElseThrow(NotFoundException::new);

        List<String> uniqueEmails = EmailNormalizer.normalizeDistinct(emails);
        String currentUserEmail = EmailNormalizer.normalize(currentUser.getEmail());
        String ownerEmail = EmailNormalizer.normalize(workspace.getOwner().getEmail());

        boolean isOwner = workspace.isOwnedBy(currentUser.getId());
        boolean isMember = workspace.hasMember(currentUser.getId());
        boolean isLeaving = isMember && uniqueEmails.size() == 1 && uniqueEmails.contains(currentUserEmail);

        // Only owner can remove members OR an actual member can remove themselves
        if (!isOwner && !isLeaving) {
            throw new ForbiddenException();
        }

        if (uniqueEmails.contains(ownerEmail)) {
            throw new BadRequestException(); // Can't remove owner
        }

        // Restrict removal strictly to actual workspace members (avoids registered-email enumeration & SSE leaks to non-members)
        Set<String> emailSet = new HashSet<>(uniqueEmails);
        List<User> usersToRemove = workspace.getMembers().stream()
                .filter(member -> emailSet.contains(EmailNormalizer.normalize(member.getEmail())))
                .toList();

        if (usersToRemove.isEmpty()) {
            return;
        }

        List<UUID> userIdsToRemove = usersToRemove.stream().map(User::getId).toList();

        taskRepository.clearAssigneesInWorkspace(userIdsToRemove, workspaceId);

        for (User user : usersToRemove) {
            workspace.removeMember(user);
        }
        repository.save(workspace);

        workspaceGroupService.pruneWorkspaceForRemovedUsers(workspaceId, userIdsToRemove);

        eventPublisher.publishEvent(new WorkspaceMembersRemovedEvent(this, workspaceId, userIdsToRemove));
    }

    @Transactional
    public void deleteWorkspace(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = repository.findByIdWithMembers(workspaceId).orElseThrow(NotFoundException::new);
        accessGuard.requireOwner(workspace, currentUserId);

        workspaceGroupService.notifyGroupsOnWorkspaceDelete(workspaceId);

        List<UUID> memberIds = workspace.getMembers().stream().map(User::getId).toList();
        eventPublisher.publishEvent(new WorkspaceDeletedEvent(this, workspaceId, memberIds));

        taskRepository.deleteAllByWorkspaceId(workspaceId);
        shopItemRepository.deleteAllByWorkspaceId(workspaceId);
        repository.removeAllMembersFromWorkspace(workspaceId);

        repository.delete(workspace);
    }

    @Transactional
    public Workspace updateWorkspace(UUID workspaceId, WorkspaceUpdateRequest request, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);
        accessGuard.requireOwner(workspace, currentUserId);

        workspace.setName(request.getName());
        workspace.setIcon(request.getIcon());
        workspace.setColor(request.getColor());
        Workspace updated = repository.saveAndFlush(workspace);

        eventPublisher.publishEvent(new WorkspaceUpdatedEvent(this, workspaceId, new WorkspaceResponse(updated)));
        return updated;
    }

    @Transactional
    public void changeOwner(UUID workspaceId, UUID newOwnerId, UUID currentUserId) {
        Workspace workspace = repository.findByIdWithMembers(workspaceId).orElseThrow(NotFoundException::new);
        accessGuard.requireOwner(workspace, currentUserId);

        if (!workspace.hasMember(newOwnerId)) {
            throw new BadRequestException();
        }

        User newOwner = userService.getById(newOwnerId).orElseThrow(NotFoundException::new);

        workspace.setOwner(newOwner);
        repository.save(workspace);

        eventPublisher.publishEvent(new WorkspaceOwnerChangedEvent(this, workspaceId, newOwnerId));
    }
}
