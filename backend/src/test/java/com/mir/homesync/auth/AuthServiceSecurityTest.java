package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.GoogleLoginRequest;
import com.mir.homesync.auth.dto.LoginRequest;
import com.mir.homesync.auth.dto.ResetPasswordRequest;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.WorkspaceInviteService;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.helpers.AuthUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceSecurityTest {

    @Mock
    private UserRepository userRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private PasswordResetTokenRepository resetTokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private OAuthUserInfoProvider oauthUserInfoProvider;
    @Mock
    private WorkspaceInviteService workspaceInviteService;
    @Mock
    private WorkspaceSseService workspaceSseService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private AuthService authService;
    private PasswordResetService passwordResetService;

    @BeforeEach
    void setUp() {
        authService = new AuthService(
                userRepository,
                refreshTokenRepository,
                passwordEncoder,
                jwtService,
                oauthUserInfoProvider,
                workspaceInviteService,
                workspaceSseService,
                eventPublisher
        );
        ReflectionTestUtils.setField(authService, "refreshExpiration", 86400000L);
        ReflectionTestUtils.setField(authService, "refreshRememberExpiration", 2592000000L);

        passwordResetService = new PasswordResetService(
                userRepository,
                resetTokenRepository,
                refreshTokenRepository,
                passwordEncoder,
                workspaceSseService,
                eventPublisher
        );
        ReflectionTestUtils.setField(passwordResetService, "resetPasswordExpiration", 900000L);
    }

    @Test
    void resetPassword_revokesAllActiveRefreshTokensForUser() {
        UUID userId = UUID.randomUUID();
        User user = new User("user@mail.com", "oldHash", "User");
        ReflectionTestUtils.setField(user, "id", userId);

        String rawToken = "reset-token-123";
        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .token(AuthUtils.hashToken(rawToken))
                .expiryDate(Instant.now().plus(10, ChronoUnit.MINUTES))
                .build();

        when(resetTokenRepository.findByToken(AuthUtils.hashToken(rawToken))).thenReturn(Optional.of(resetToken));
        when(passwordEncoder.encode("NewPassword123")).thenReturn("newHash");

        ResetPasswordRequest request = new ResetPasswordRequest();
        request.setToken(rawToken);
        request.setNewPassword("NewPassword123");

        passwordResetService.resetPassword(request);

        verify(refreshTokenRepository).deleteByUser_Id(userId);
        verify(workspaceSseService).disconnectUserAfterCommit(userId);
        assertThat(user.isEmailVerified()).isTrue();
    }

    @Test
    void login_withUppercaseAndWhitespaceEmail_normalizesBeforeLookup() {
        UUID userId = UUID.randomUUID();
        User user = new User("alice@mail.com", "encodedHash", "Alice");
        ReflectionTestUtils.setField(user, "id", userId);

        when(userRepository.findByEmail("alice@mail.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("secret123", "encodedHash")).thenReturn(true);
        when(jwtService.generateToken(userId)).thenReturn("jwt-token");

        var session = authService.login(new LoginRequest("  Alice@Mail.COM  ", "secret123", false));

        assertThat(session.response().getEmail()).isEqualTo("alice@mail.com");
        assertThat(session.refreshToken()).isNotBlank();
    }

    @Test
    void loginWithGoogle_whenInviteTokenThrowsForbidden_doesNotSwallowIntoUnauthorized() {
        User user = new User("google@mail.com", "hash", "Google User");
        user.setEmailVerified(true);
        ReflectionTestUtils.setField(user, "id", UUID.randomUUID());

        when(oauthUserInfoProvider.verifyAndFetchUser("valid-token"))
                .thenReturn(new OAuthUserInfoProvider.OAuthUserInfo("google@mail.com", "Google User"));
        when(userRepository.findByEmail("google@mail.com")).thenReturn(Optional.of(user));
        doThrow(new ForbiddenException()).when(workspaceInviteService).processInviteToken(user, "wrong-email-invite");

        GoogleLoginRequest req = new GoogleLoginRequest("valid-token", "wrong-email-invite");

        assertThatThrownBy(() -> authService.loginWithGoogle(req))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void loginWithGoogle_whenExistingAccountIsUnverified_rotatesPasswordRevokesSessionsAndDisconnectsSse() {
        UUID userId = UUID.randomUUID();
        User preRegistered = new User("victim@gmail.com", "attacker-password-hash", "Attacker");
        preRegistered.setEmailVerified(false);
        ReflectionTestUtils.setField(preRegistered, "id", userId);

        when(oauthUserInfoProvider.verifyAndFetchUser("valid-google-token"))
                .thenReturn(new OAuthUserInfoProvider.OAuthUserInfo("victim@gmail.com", "Real Owner"));
        when(userRepository.findByEmail("victim@gmail.com")).thenReturn(Optional.of(preRegistered));
        when(passwordEncoder.encode(anyString())).thenReturn("rotated-random-hash");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));
        when(jwtService.generateToken(userId)).thenReturn("fresh-jwt");

        AuthSessionResult result = authService.loginWithGoogle(new GoogleLoginRequest("valid-google-token", null));

        assertThat(preRegistered.getPasswordHash()).isEqualTo("rotated-random-hash");
        assertThat(preRegistered.isEmailVerified()).isTrue();
        assertThat(preRegistered.getName()).isEqualTo("Real Owner");
        assertThat(result.response().getName()).isEqualTo("Real Owner");
        verify(refreshTokenRepository).deleteByUser_Id(userId);
        verify(workspaceSseService).disconnectUserAfterCommit(userId);
    }

    @Test
    void refreshToken_whenOriginalTokenHadRememberMe_preserves30DayExpiration() {
        UUID userId = UUID.randomUUID();
        User user = new User("user@mail.com", "hash", "User");
        ReflectionTestUtils.setField(user, "id", userId);

        String rawRefresh = "raw-remember-token";
        RefreshToken existing = RefreshToken.builder()
                .user(user)
                .token(AuthUtils.hashToken(rawRefresh))
                .expiryDate(Instant.now().plus(20, ChronoUnit.DAYS))
                .rememberMe(true)
                .build();

        when(refreshTokenRepository.findByToken(AuthUtils.hashToken(rawRefresh))).thenReturn(Optional.of(existing));
        when(jwtService.generateToken(userId)).thenReturn("new-jwt");

        ArgumentCaptor<RefreshToken> savedCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        AuthSessionResult result = authService.refreshToken(rawRefresh);

        verify(refreshTokenRepository).save(savedCaptor.capture());
        // Must be > 20 days in the future (rememberMe = 30d), not 24h
        assertThat(savedCaptor.getValue().getExpiryDate()).isAfter(Instant.now().plus(20, ChronoUnit.DAYS));
        assertThat(result.refreshExpirationMs()).isEqualTo(2592000000L);
    }

    @Test
    void loginWithGoogle_defaultsToRememberMe30DaySessionAndRespectsExplicitFalse() {
        UUID userId = UUID.randomUUID();
        User user = new User("google@mail.com", "hash", "Google User");
        user.setEmailVerified(true);
        ReflectionTestUtils.setField(user, "id", userId);

        when(oauthUserInfoProvider.verifyAndFetchUser("valid-google-token"))
                .thenReturn(new OAuthUserInfoProvider.OAuthUserInfo("google@mail.com", "Google User"));
        when(userRepository.findByEmail("google@mail.com")).thenReturn(Optional.of(user));
        when(jwtService.generateToken(userId)).thenReturn("fresh-jwt");

        AuthSessionResult defaultResult = authService.loginWithGoogle(new GoogleLoginRequest("valid-google-token"));
        assertThat(defaultResult.refreshExpirationMs()).isEqualTo(2592000000L);

        AuthSessionResult shortResult = authService.loginWithGoogle(new GoogleLoginRequest("valid-google-token", null, false));
        assertThat(shortResult.refreshExpirationMs()).isEqualTo(86400000L);

        ArgumentCaptor<RefreshToken> savedCaptor = ArgumentCaptor.forClass(RefreshToken.class);
        verify(refreshTokenRepository, times(2)).save(savedCaptor.capture());
        assertThat(savedCaptor.getAllValues().get(0).isRememberMe()).isTrue();
        assertThat(savedCaptor.getAllValues().get(1).isRememberMe()).isFalse();
    }
}
