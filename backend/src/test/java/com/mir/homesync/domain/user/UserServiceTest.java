package com.mir.homesync.domain.user;

import com.mir.homesync.auth.PasswordResetTokenRepository;
import com.mir.homesync.auth.RefreshTokenRepository;
import com.mir.homesync.domain.task.TaskRepository;
import com.mir.homesync.domain.user.dto.PasswordChangeRequest;
import com.mir.homesync.domain.user.dto.UserUpdateRequest;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class UserServiceTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private WorkspaceRepository workspaceRepository;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;
    @Mock
    private WorkspaceSseService workspaceSseService;

    @InjectMocks
    private UserService userService;

    @Test
    void changePassword_revokesAllActiveRefreshTokens() {
        UUID userId = UUID.randomUUID();
        User user = new User("user@mail.com", "oldHash", "User");
        ReflectionTestUtils.setField(user, "id", userId);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("OldPass123", "oldHash")).thenReturn(true);
        when(passwordEncoder.encode("NewPass123")).thenReturn("newHash");

        PasswordChangeRequest request = new PasswordChangeRequest();
        request.setOldPassword("OldPass123");
        request.setNewPassword("NewPass123");

        userService.changePassword(userId, request);

        verify(refreshTokenRepository).deleteByUser_Id(userId);
    }

    @Test
    void updateUser_normalizesEmailToLowercaseTrimmed() {
        UUID userId = UUID.randomUUID();
        User user = new User("old@mail.com", "hash", "Old Name");
        ReflectionTestUtils.setField(user, "id", userId);

        when(userRepository.findById(userId)).thenReturn(Optional.of(user));
        when(userRepository.findByEmail("new@mail.com")).thenReturn(Optional.empty());
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        UserUpdateRequest req = new UserUpdateRequest();
        req.setName("New Name");
        req.setEmail("  New@Mail.COM ");

        User updated = userService.updateUser(userId, req);

        assertThat(updated.getEmail()).isEqualTo("new@mail.com");
    }
}
