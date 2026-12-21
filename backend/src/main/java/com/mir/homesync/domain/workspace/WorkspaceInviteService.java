package com.mir.homesync.domain.workspace;

import com.mir.homesync.auth.dto.InviteVerifyResponse;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.dto.WorkspaceMemberResponse;
import com.mir.homesync.events.UserInvitedEvent;
import com.mir.homesync.events.workspace.WorkspaceMembersAddedEvent;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.helpers.AuthUtils;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class WorkspaceInviteService {

    private static final int INVITE_EXPIRY_DAYS = 7;

    private final WorkspaceInviteRepository inviteRepository;
    private final WorkspaceRepository workspaceRepository;
    private final ApplicationEventPublisher eventPublisher;

    public WorkspaceInviteService(
            WorkspaceInviteRepository inviteRepository,
            WorkspaceRepository workspaceRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.inviteRepository = inviteRepository;
        this.workspaceRepository = workspaceRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public void createInvites(Workspace workspace, List<String> newEmails) {
        if (newEmails == null || newEmails.isEmpty()) {
            return;
        }

        List<WorkspaceInvite> invitesToSave = new ArrayList<>();
        for (String email : newEmails) {
            // Store SHA-256 hash in DB, send raw token in email link
            String rawToken = UUID.randomUUID().toString();
            WorkspaceInvite invite = WorkspaceInvite.builder()
                    .workspace(workspace)
                    .email(email)
                    .token(AuthUtils.hashToken(rawToken))
                    .expiresAt(Instant.now().plus(INVITE_EXPIRY_DAYS, ChronoUnit.DAYS))
                    .build();
            invitesToSave.add(invite);
            eventPublisher.publishEvent(new UserInvitedEvent(email, workspace.getName(), rawToken, true));
        }
        inviteRepository.saveAll(invitesToSave);
    }

    @Transactional(noRollbackFor = BadRequestException.class)
    public InviteVerifyResponse verifyInviteToken(String token) {
        if (token == null || token.isBlank()) {
            throw new BadRequestException();
        }

        String hashedToken = AuthUtils.hashToken(token);
        WorkspaceInvite invite = inviteRepository.findByToken(hashedToken)
                .orElseThrow(NotFoundException::new);

        if (invite.isExpired()) {
            inviteRepository.delete(invite);
            throw new BadRequestException();
        }

        return new InviteVerifyResponse(invite.getEmail(), invite.getWorkspace().getName());
    }

    @Transactional(noRollbackFor = ForbiddenException.class)
    public void processInviteToken(User user, String token) {
        if (token == null || token.isBlank()) {
            return;
        }

        String hashedToken = AuthUtils.hashToken(token);
        WorkspaceInvite invite = inviteRepository.findByToken(hashedToken)
                .orElseThrow(NotFoundException::new);

        if (invite.isExpired()) {
            inviteRepository.delete(invite);
            throw new ForbiddenException();
        }

        // Reject registration/login via invite token if email does not match the invitation
        if (!invite.getEmail().equalsIgnoreCase(user.getEmail())) {
            throw new ForbiddenException();
        }

        Workspace workspace = invite.getWorkspace();
        workspace.addMember(user);

        workspaceRepository.save(workspace);
        inviteRepository.delete(invite);

        List<WorkspaceMemberResponse> added = List.of(new WorkspaceMemberResponse(user));
        eventPublisher.publishEvent(new WorkspaceMembersAddedEvent(this, workspace.getId(), added));
    }
}
