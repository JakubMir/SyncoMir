package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserService;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateRequest;
import com.mir.homesync.events.UserInvitedEvent;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.ValidationUtils;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class WorkspaceService {
    private final WorkspaceRepository repository;
    private final UserService userService;
    private final WorkspaceInviteRepository inviteRepository;
    private final ApplicationEventPublisher eventPublisher;

    public WorkspaceService(WorkspaceRepository workspaceRepository, UserService userService, WorkspaceInviteRepository inviteRepository, ApplicationEventPublisher eventPublisher){
        this.repository = workspaceRepository;
        this.userService = userService;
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
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        boolean isMember = workspace.getMembers().stream()
                .anyMatch(u -> u.getId().equals(currentUserId));

        if (!isMember) {
            throw new ForbiddenException();
        }
        return workspace;
    }

    @Transactional(readOnly = true)
    public List<Workspace> getWorkspacesByMember(UUID currentUserId){
        return repository.findAllByMembers_IdOrderByCreatedAtDesc(currentUserId);
    }

    @Transactional(readOnly = true)
    public Set<User> getWorkspaceMembers(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = getWorkspaceForMember(workspaceId, currentUserId); // Recycle ownership
        return workspace.getMembers();
    }

    @Transactional
    public void addMembers(UUID workspaceId, List<String> emails, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }

        Set<String> existingMembersEmails = workspace.getMembers().stream()
                .map(User::getEmail)
                .collect(Collectors.toSet());

        // Can't add owner and existing members again
        List<String> emailsToProcess = emails.stream()
                .filter(email -> !email.equals(workspace.getOwner().getEmail()))
                .filter(email -> !existingMembersEmails.contains(email))
                .toList();


        List<User> existingUsers = userService.getUsersByEmails(emailsToProcess);

        existingUsers.forEach(user -> {
            workspace.addMember(user);
            // Create event (token is null, isNewUser is false)
            eventPublisher.publishEvent(new UserInvitedEvent(user.getEmail(), workspace.getName(), null, false));
        });

        List<String> existingEmails = existingUsers.stream().map(User::getEmail).toList();
        List<String> newEmailsToInvite = emailsToProcess.stream()
                .filter(email -> !existingEmails.contains(email))
                .toList();

        newEmailsToInvite.forEach(email -> {
            String token = UUID.randomUUID().toString();

            WorkspaceInvite invite = WorkspaceInvite.builder()
                    .workspace(workspace)
                    .email(email)
                    .token(token)
                    .expiresAt(Instant.now().plus(7, ChronoUnit.DAYS))
                    .build();

            inviteRepository.save(invite);

            // Create event (send token, isNewUser is true)
            eventPublisher.publishEvent(new UserInvitedEvent(email, workspace.getName(), token, true));
        });

        repository.save(workspace);
    }

    // TODO event to send mail to removed members ?
    @Transactional
    public void removeMembers(UUID workspaceId, List<String> emails, User currentUser){
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        boolean isOwner = workspace.getOwner().getId().equals(currentUser.getId());
        boolean isLeaving = emails.size() == 1 && emails.contains(currentUser.getEmail());

        // Only owner can remove members OR member can remove himself
        if (!isOwner && !isLeaving) {
            throw new ForbiddenException();
        }

        if (emails.contains(workspace.getOwner().getEmail())) {
            throw new BadRequestException(); // Cant remove owner
        }

        List<User> usersToRemove = userService.getUsersByEmails(emails);
        ValidationUtils.requireSameSize(usersToRemove, emails, NotFoundException::new);

        usersToRemove.forEach(workspace::removeMember);
        repository.save(workspace);
    }

    @Transactional
    public void deleteWorkspace(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }

        for (User member : workspace.getMembers()) {
            member.getWorkspaces().remove(workspace);
        }
        workspace.getMembers().clear();
        repository.delete(workspace);
    }

    @Transactional
    public Workspace updateWorkspace(UUID workspaceId, WorkspaceUpdateRequest request, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }

        workspace.setName(request.getName());
        workspace.setIcon(request.getIcon());
        workspace.setColor(request.getColor());
        return repository.save(workspace);
    }

    @Transactional
    public void changeOwner(UUID workspaceId, UUID newOwnerId, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new UnauthorizedException();
        }

        User newOwner = userService.getById(newOwnerId).orElseThrow(NotFoundException::new);

        workspace.addMember(newOwner); // If new owner is not member
        workspace.setOwner(newOwner);
        repository.save(workspace);
    }
}