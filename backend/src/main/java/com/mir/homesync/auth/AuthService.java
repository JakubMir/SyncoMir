package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.WorkspaceInviteService;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.events.UserRegisteredEvent;
import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.AuthUtils;
import com.mir.homesync.utils.helpers.EmailNormalizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final OAuthUserInfoProvider oauthUserInfoProvider;
    private final WorkspaceInviteService workspaceInviteService;
    private final WorkspaceSseService workspaceSseService;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${homesync.jwt.refresh-expiration}")
    private long refreshExpiration;

    @Value("${homesync.jwt.refresh-remember-expiration}")
    private long refreshRememberExpiration;

    public AuthService(
            UserRepository userRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            OAuthUserInfoProvider oauthUserInfoProvider,
            WorkspaceInviteService workspaceInviteService,
            WorkspaceSseService workspaceSseService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.oauthUserInfoProvider = oauthUserInfoProvider;
        this.workspaceInviteService = workspaceInviteService;
        this.workspaceSseService = workspaceSseService;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public AuthSessionResult register(RegisterRequest request) {
        String normalizedEmail = EmailNormalizer.normalize(request.getEmail());
        if (userRepository.findByEmail(normalizedEmail).isPresent()) {
            throw new ConflictException();
        }

        String hash = passwordEncoder.encode(request.getPassword());
        User user = new User(normalizedEmail, hash, request.getName());

        user = userRepository.save(user);

        if (request.getToken() != null && !request.getToken().isBlank()) {
            workspaceInviteService.processInviteToken(user, request.getToken());
        }

        eventPublisher.publishEvent(new UserRegisteredEvent(user.getEmail(), user.getName()));

        return issueSession(user, refreshExpiration, false);
    }

    @Transactional
    public AuthSessionResult login(LoginRequest request) {
        String normalizedEmail = EmailNormalizer.normalize(request.getEmail());
        User user = userRepository.findByEmail(normalizedEmail)
                .orElseThrow(UnauthorizedException::new);

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException();
        }

        boolean rememberMe = request.isRememberMe();
        long chosenExpiration = rememberMe
                ? refreshRememberExpiration
                : refreshExpiration;

        return issueSession(user, chosenExpiration, rememberMe);
    }

    @Transactional
    public AuthSessionResult loginWithGoogle(GoogleLoginRequest request) {
        OAuthUserInfoProvider.OAuthUserInfo userInfo = oauthUserInfoProvider.verifyAndFetchUser(request.getIdToken());
        String normalizedEmail = EmailNormalizer.normalize(userInfo.email());

        // Find existing user or auto-register with a random password (user logs in via Google)
        boolean[] isNewUser = {false};
        User user = userRepository.findByEmail(normalizedEmail).orElseGet(() -> {
            isNewUser[0] = true;
            String randomPassword = UUID.randomUUID().toString();
            String hash = passwordEncoder.encode(randomPassword);
            User newUser = new User(normalizedEmail, hash, userInfo.name());
            newUser.setEmailVerified(true);
            return userRepository.save(newUser);
        });

        // Prevent pre-account takeover: if an unverified local account exists for this Google-verified email,
        // rotate its password hash, revoke all active sessions/SSE streams, and mark the email verified.
        if (!isNewUser[0] && !user.isEmailVerified()) {
            user.setPasswordHash(passwordEncoder.encode(UUID.randomUUID().toString()));
            user.setName(userInfo.name());
            user.setEmailVerified(true);
            user = userRepository.save(user);
            refreshTokenRepository.deleteByUser_Id(user.getId());
            workspaceSseService.disconnectUserAfterCommit(user.getId());
        }

        // Process workspace invite outside any OAuth catch block so Forbidden/NotFound propagate cleanly
        if (request.getToken() != null && !request.getToken().isBlank()) {
            workspaceInviteService.processInviteToken(user, request.getToken());
        }

        if (isNewUser[0]) {
            eventPublisher.publishEvent(new UserRegisteredEvent(user.getEmail(), user.getName()));
        }

        boolean rememberMe = !Boolean.FALSE.equals(request.getRememberMe());
        long chosenExpiration = rememberMe ? refreshRememberExpiration : refreshExpiration;
        return issueSession(user, chosenExpiration, rememberMe);
    }

    @Transactional
    public void logout(String refreshToken) {
        if (refreshToken == null || refreshToken.isBlank()) {
            return;
        }
        String hashedToken = AuthUtils.hashToken(refreshToken);

        refreshTokenRepository.findByToken(hashedToken)
                .ifPresent(refreshTokenRepository::delete);
    }

    // Avoid rollback on UnauthorizedException -> expired token must be deleted
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthSessionResult refreshToken(String rawRefreshToken) {
        if (rawRefreshToken == null || rawRefreshToken.isBlank()) {
            throw new UnauthorizedException();
        }

        String hashedToken = AuthUtils.hashToken(rawRefreshToken);

        RefreshToken refreshTokenEntity = refreshTokenRepository.findByToken(hashedToken)
                .orElseThrow(UnauthorizedException::new);

        if (refreshTokenEntity.isExpired()) {
            refreshTokenRepository.delete(refreshTokenEntity);
            throw new UnauthorizedException();
        }

        User user = refreshTokenEntity.getUser();
        boolean rememberMe = refreshTokenEntity.isRememberMe();
        refreshTokenRepository.delete(refreshTokenEntity);

        long nextExpiration = rememberMe ? refreshRememberExpiration : refreshExpiration;
        return issueSession(user, nextExpiration, rememberMe);
    }

    private AuthSessionResult issueSession(User user, long expirationMs, boolean rememberMe) {
        String accessToken = jwtService.generateToken(user.getId());
        String refreshTokenStr = UUID.randomUUID().toString();
        saveRefreshToken(user, refreshTokenStr, expirationMs, rememberMe);

        AuthResponse response = new AuthResponse(
                user.getId(),
                user.getEmail(),
                accessToken,
                user.getName()
        );
        return new AuthSessionResult(response, refreshTokenStr, expirationMs);
    }

    private void saveRefreshToken(User user, String token, long expirationMs, boolean rememberMe) {
        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(AuthUtils.hashToken(token))
                .expiryDate(Instant.now().plusMillis(expirationMs))
                .rememberMe(rememberMe)
                .build();
        refreshTokenRepository.save(refreshToken);
    }
}
