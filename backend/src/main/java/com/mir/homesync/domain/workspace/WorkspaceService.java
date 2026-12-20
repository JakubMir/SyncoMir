package com.mir.homesync.domain.workspace;

import com.mir.homesync.auth.dto.InviteVerifyResponse;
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
import com.mir.homesync.utils.helpers.AuthUtils;
import com.mir.homesync.utils.helpers.EmailNormalizer;
import com.mir.homesync.utils.helpers.ValidationUtils;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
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

    private final WorkspaceInviteRepository inviteRepository;
    private final ApplicationEventPublisher eventPublisher;

    public WorkspaceService(WorkspaceRepository workspaceRepository, WorkspaceAccessGuard accessGuard, UserService userService, TaskRepository taskRepository, ShopItemRepository shopItemRepository, WorkspaceInviteRepository inviteRepository, ApplicationEventPublisher eventPublisher){
        this.repository = workspaceRepository;
        this.accessGuard = accessGuard;
        this.userService = userService;
        this.taskRepository = taskRepository;
        this.shopItemRepository = shopItemRepository;
        this.inviteRepository = inviteRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public Workspace createWorkspace(WorkspaceRequest workspaceRequest, UUID currentUserId){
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
    public List<Workspace> getWorkspacesByMember(UUID currentUserId){
        return repository.findAllByMembers_IdOrderByCreatedAtDesc(currentUserId);
    }

    @Transactional(readOnly = true)
    public Set<User> getWorkspaceMembers(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = getWorkspaceForMember(workspaceId, currentUserId);
        return workspace.getMembers();
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public InviteVerifyResponse verifyInviteToken(String token) {
        if (token == null || token.isBlank()) {
            throw new BadRequestException();
        }

        String hashedToken = AuthUtils.hashToken(token);
        WorkspaceInvite invite = inviteRepository.findByToken(hashedToken)
                .orElseThrow(NotFoundException::new);

        if (invite.getExpiresAt().isBefore(Instant.now())) {
            inviteRepository.delete(invite);
            throw new BadRequestException();
        }

        return new InviteVerifyResponse(invite.getEmail(), invite.getWorkspace().getName());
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

        if (!newEmailsToInvite.isEmpty()) {
            List<WorkspaceInvite> invitesToSave = new ArrayList<>();
            for (String email : newEmailsToInvite) {
                // Store SHA-256 hash in DB, send raw token in email link
                String rawToken = UUID.randomUUID().toString();
                WorkspaceInvite invite = WorkspaceInvite.builder()
                        .workspace(workspace)
                        .email(email)
                        .token(AuthUtils.hashToken(rawToken))
                        .expiresAt(Instant.now().plus(7, ChronoUnit.DAYS))
                        .build();
                invitesToSave.add(invite);
                eventPublisher.publishEvent(new UserInvitedEvent(email, workspace.getName(), rawToken, true));
            }
            inviteRepository.saveAll(invitesToSave);
        }

        repository.save(workspace);
    }

    // TODO event to send mail to removed members + socket update to remove ws their ui ?
    @Transactional
    public void removeMembers(UUID workspaceId, List<String> emails, User currentUser){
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
            throw new BadRequestException(); // Cant remove owner
        }

        List<User> usersToRemove = userService.getUsersByEmails(uniqueEmails);
        ValidationUtils.requireSameSize(usersToRemove, uniqueEmails, NotFoundException::new);

        List<UUID> userIdsToRemove = usersToRemove.stream().map(User::getId).toList();

        taskRepository.clearAssigneesInWorkspace(userIdsToRemove, workspaceId);

        for (User user : usersToRemove) {
            workspace.removeMember(user);
        }
        repository.save(workspace);

        eventPublisher.publishEvent(new WorkspaceMembersRemovedEvent(this, workspaceId, userIdsToRemove));
    }

    @Transactional
    public void deleteWorkspace(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = repository.findByIdWithMembers(workspaceId).orElseThrow(NotFoundException::new);
        accessGuard.requireOwner(workspace, currentUserId);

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

        // TODO email or app notification that user is the new owner ?
        User newOwner = userService.getById(newOwnerId).orElseThrow(NotFoundException::new);

        workspace.addMember(newOwner); // If new owner is not member
        workspace.setOwner(newOwner);
        repository.save(workspace);

        eventPublisher.publishEvent(new WorkspaceOwnerChangedEvent(this, workspaceId, newOwnerId));
    }

    @Transactional(noRollbackFor = ForbiddenException.class)
    public void processInviteToken(User user, String token) {
        if (token == null || token.isBlank()) {
            return;
        }

        String hashedToken = AuthUtils.hashToken(token);
        WorkspaceInvite invite = inviteRepository.findByToken(hashedToken).orElseThrow(NotFoundException::new);

        if (invite.getExpiresAt().isBefore(Instant.now())) {
            inviteRepository.delete(invite);
            throw new ForbiddenException();
        }

        // If someone tries to register via token with diff mail
        if (!invite.getEmail().equalsIgnoreCase(user.getEmail())) {
            throw new ForbiddenException();
        }

        Workspace workspace = invite.getWorkspace();
        workspace.addMember(user);

        repository.save(workspace);
        inviteRepository.delete(invite);

        List<WorkspaceMemberResponse> added = List.of(new WorkspaceMemberResponse(user));
        eventPublisher.publishEvent(new WorkspaceMembersAddedEvent(this, workspace.getId(), added));
        // TODO notify owner about new user via event ?
    }
}