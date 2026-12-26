package com.mir.homesync.domain.user;

import com.mir.homesync.auth.PasswordResetTokenRepository;
import com.mir.homesync.auth.RefreshTokenRepository;
import com.mir.homesync.domain.group.WorkspaceGroupService;
import com.mir.homesync.domain.task.TaskRepository;
import com.mir.homesync.domain.user.dto.PasswordChangeRequest;
import com.mir.homesync.domain.user.dto.UserUpdateRequest;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.events.UserDeletedEvent;
import com.mir.homesync.events.workspace.WorkspaceMembersRemovedEvent;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.EmailNormalizer;

import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final WorkspaceRepository workspaceRepository;
    private final TaskRepository taskRepository;

    private final PasswordEncoder passwordEncoder;

    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final WorkspaceSseService workspaceSseService;
    private final WorkspaceGroupService workspaceGroupService;
    private final ApplicationEventPublisher eventPublisher;

    public UserService(
            UserRepository userRepository,
            WorkspaceRepository workspaceRepository,
            TaskRepository taskRepository,
            PasswordEncoder passwordEncoder,
            RefreshTokenRepository refreshTokenRepository,
            PasswordResetTokenRepository passwordResetTokenRepository,
            WorkspaceSseService workspaceSseService,
            WorkspaceGroupService workspaceGroupService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.userRepository = userRepository;
        this.workspaceRepository = workspaceRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.workspaceSseService = workspaceSseService;
        this.workspaceGroupService = workspaceGroupService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public Optional<User> getById(UUID id){
        return userRepository.findById(id);
    }

    @Transactional(readOnly = true)
    public List<User> getUsersByEmails(List<String> emails) {
        return userRepository.findAllByEmailIn(EmailNormalizer.normalizeDistinct(emails));
    }

    @Transactional(readOnly = true)
    public Optional<User> getByEmail(String email){
        return userRepository.findByEmail(EmailNormalizer.normalize(email));
    }

    @Transactional
    public User updateUser(UUID id, UserUpdateRequest request){
        User user = userRepository.findById(id).orElseThrow(NotFoundException::new);
        String normalizedEmail = EmailNormalizer.normalize(request.getEmail());

        // check if email is taken
        if (userRepository.findByEmail(normalizedEmail).isPresent() &&
                !user.getEmail().equalsIgnoreCase(normalizedEmail)) {
            throw new ConflictException();
        }

        user.setName(request.getName());
        user.setEmail(normalizedEmail);
        return userRepository.save(user);
    }

    @Transactional
    public void changePassword(UUID id, PasswordChangeRequest request) {
        User user = userRepository.findById(id).orElseThrow(NotFoundException::new);

        // check if user knows his old password
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException();
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
        refreshTokenRepository.deleteByUser_Id(user.getId());
    }

    @Transactional
    public void deleteUser(UUID id) {
        User user = userRepository.findById(id).orElseThrow(NotFoundException::new);
        String userEmail = user.getEmail();
        String userName = user.getName();

        List<Workspace> memberWorkspaces = workspaceRepository.findAllByMembers_IdOrderByCreatedAtDesc(user.getId());

        // Block deletion only when the user owns a shared workspace with other members
        boolean ownsSharedWorkspace = memberWorkspaces.stream()
                .anyMatch(ws -> ws.isOwnedBy(id) && ws.getMembers().size() > 1);
        if (ownsSharedWorkspace) {
            throw new BadRequestException();
        }

        List<UUID> soloOwnedWorkspaceIds = memberWorkspaces.stream()
                .filter(ws -> ws.isOwnedBy(id))
                .map(Workspace::getId)
                .toList();
        List<UUID> otherMemberWorkspaceIds = memberWorkspaces.stream()
                .filter(ws -> !ws.isOwnedBy(id))
                .map(Workspace::getId)
                .toList();

        workspaceGroupService.notifySharedGroupsOnUserDelete(id);

        refreshTokenRepository.deleteByUser_Id(id);
        passwordResetTokenRepository.deleteByUserId(id);

        taskRepository.clearAssigneeFromAllTasks(id);
        workspaceRepository.removeUserFromAllWorkspaces(id);

        // Auto-delete solo workspaces owned by the user (tasks, shop items, meal plans, invites cascade in DB)
        if (!soloOwnedWorkspaceIds.isEmpty()) {
            workspaceRepository.deleteAllByIdInBatch(soloOwnedWorkspaceIds);
        }

        userRepository.deleteById(id);

        eventPublisher.publishEvent(new UserDeletedEvent(userEmail, userName));

        // Notify remaining members of shared workspaces after commit so open tabs drop the deleted member
        for (UUID workspaceId : otherMemberWorkspaceIds) {
            eventPublisher.publishEvent(new WorkspaceMembersRemovedEvent(this, workspaceId, List.of(user.getId())));
        }

        // Disconnect the deleted user's SSE stream only after the DB transaction commits
        disconnectUserAfterCommit(user.getId());
    }

    private void disconnectUserAfterCommit(UUID userId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    workspaceSseService.disconnectUser(userId);
                }
            });
        } else {
            workspaceSseService.disconnectUser(userId);
        }
    }
}
