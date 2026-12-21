package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.WorkspaceInviteService;
import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.AuthUtils;
import com.mir.homesync.utils.helpers.EmailNormalizer;
import org.springframework.beans.factory.annotation.Value;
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
            WorkspaceInviteService workspaceInviteService
    ) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.oauthUserInfoProvider = oauthUserInfoProvider;
        this.workspaceInviteService = workspaceInviteService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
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

        return issueAuthResponse(user, refreshExpiration, false);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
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

        return issueAuthResponse(user, chosenExpiration, rememberMe);
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        OAuthUserInfoProvider.OAuthUserInfo userInfo = oauthUserInfoProvider.verifyAndFetchUser(request.getIdToken());
        String normalizedEmail = EmailNormalizer.normalize(userInfo.email());

        // Find existing user or auto-register with a random password (user logs in via Google)
        User user = userRepository.findByEmail(normalizedEmail).orElseGet(() -> {
            String randomPassword = UUID.randomUUID().toString();
            String hash = passwordEncoder.encode(randomPassword);
            User newUser = new User(normalizedEmail, hash, userInfo.name());
            return userRepository.save(newUser);
        });

        // Process workspace invite outside any OAuth catch block so Forbidden/NotFound propagate cleanly
        if (request.getToken() != null && !request.getToken().isBlank()) {
            workspaceInviteService.processInviteToken(user, request.getToken());
        }

        return issueAuthResponse(user, refreshExpiration, false);
    }

    @Transactional
    public void logout(String refreshToken) {
        String hashedToken = AuthUtils.hashToken(refreshToken);

        refreshTokenRepository.findByToken(hashedToken)
                .ifPresent(refreshTokenRepository::delete);
    }

    // Avoid rollback on UnauthorizedException -> expired token must be deleted
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String hashedToken = AuthUtils.hashToken(request.getRefreshToken());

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
        return issueAuthResponse(user, nextExpiration, rememberMe);
    }

    private AuthResponse issueAuthResponse(User user, long expirationMs, boolean rememberMe) {
        String accessToken = jwtService.generateToken(user.getId());
        String refreshTokenStr = UUID.randomUUID().toString();
        saveRefreshToken(user, refreshTokenStr, expirationMs, rememberMe);

        return new AuthResponse(
                user.getId(),
                user.getEmail(),
                accessToken,
                refreshTokenStr,
                user.getName()
        );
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
