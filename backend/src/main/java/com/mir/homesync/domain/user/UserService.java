package com.mir.homesync.domain.user;

import com.mir.homesync.auth.PasswordResetTokenRepository;
import com.mir.homesync.auth.RefreshTokenRepository;
import com.mir.homesync.domain.task.TaskRepository;
import com.mir.homesync.domain.user.dto.PasswordChangeRequest;
import com.mir.homesync.domain.user.dto.UserUpdateRequest;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class UserService {
    private final UserRepository userRepository;
    private final WorkspaceRepository workspaceRepository;
    private final TaskRepository taskRepository;

    private final BCryptPasswordEncoder passwordEncoder;

    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;

    public UserService(UserRepository userRepository, WorkspaceRepository workspaceRepository, TaskRepository taskRepository, BCryptPasswordEncoder passwordEncoder, RefreshTokenRepository refreshTokenRepository, PasswordResetTokenRepository passwordResetTokenRepository) {
        this.userRepository = userRepository;
        this.workspaceRepository = workspaceRepository;
        this.taskRepository = taskRepository;
        this.passwordEncoder = passwordEncoder;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
    }

    @Transactional(readOnly = true)
    public Optional<User> getById(UUID id){
        return userRepository.findById(id);
    }

    @Transactional(readOnly = true)
    public List<User> getUsersByEmails(List<String> emails) {
        return userRepository.findAllByEmailIn(emails);
    }

    @Transactional(readOnly = true)
    public Optional<User> getByEmail(String email){
        return userRepository.findByEmail(email);
    }

    @Transactional
    public User updateUser(UUID id, UserUpdateRequest request){
        User user = userRepository.findById(id).orElseThrow(NotFoundException::new);

        // check if email is taken
        if (userRepository.findByEmail(request.getEmail()).isPresent() &&
                !user.getEmail().equals(request.getEmail()) ) {
            throw new ConflictException();
        }

        user.setName(request.getName());
        user.setEmail(request.getEmail());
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
    }

    @Transactional
    public void deleteUser(UUID id) {
        User user = userRepository.findById(id).orElseThrow(NotFoundException::new);

        if (workspaceRepository.existsByOwnerId(id)) {
            throw new BadRequestException();
        }

        refreshTokenRepository.deleteByUser_Id(user.getId());
        passwordResetTokenRepository.deleteByUserId(user.getId());

        taskRepository.clearAssigneeFromAllTasks(user.getId());
        workspaceRepository.removeUserFromAllWorkspaces(user.getId());

        userRepository.delete(user);
    }
}
