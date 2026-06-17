package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.WorkspaceService;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.AuthUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordResetTokenRepository resetTokenRepository;

    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    private final WorkspaceService workspaceService;

    private final RestTemplate restTemplate;

    private final EmailService emailService;

    @Value("${homesync.jwt.refresh-expiration}")
    private long refreshExpiration;

    @Value("${homesync.jwt.refresh-remember-expiration}")
    private long refreshRememberExpiration;

    @Value("${homesync.jwt.reset-password-expiration}")
    private long resetPasswordExpiration;

    @Value("${homesync.cors.allowed-origins}")
    String frontendUrl;

    public AuthService(UserRepository userRepository, RefreshTokenRepository refreshTokenRepository, BCryptPasswordEncoder passwordEncoder, JwtService jwtService, RestTemplate restTemplate, PasswordResetTokenRepository resetTokenRepository, WorkspaceService workspaceService, EmailService emailService) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.restTemplate = restTemplate;
        this.resetTokenRepository = resetTokenRepository;
        this.workspaceService = workspaceService;
        this.emailService = emailService;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new ConflictException();
        }

        String hash = passwordEncoder.encode(request.getPassword());
        User user = new User(request.getEmail(), hash, request.getName());

        user = userRepository.save(user);

        if (request.getToken() != null && !request.getToken().isBlank()) {
            workspaceService.processInviteToken(user, request.getToken());
        }

        String accessToken = jwtService.generateToken(user.getEmail());
        String refreshTokenStr = UUID.randomUUID().toString();

        saveRefreshToken(user, refreshTokenStr, refreshExpiration);

        return new AuthResponse(
                user.getId(),
                user.getEmail(),
                accessToken,
                refreshTokenStr,
                user.getName()
        );
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(UnauthorizedException::new);

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException();
        }

        String accessToken = jwtService.generateToken(user.getEmail());
        String refreshTokenStr = UUID.randomUUID().toString();

        long chosenExpiration = request.isRememberMe()
                ? refreshRememberExpiration
                : refreshExpiration;

        saveRefreshToken(user, refreshTokenStr, chosenExpiration);

        return new AuthResponse(
                user.getId(),
                user.getEmail(),
                accessToken,
                refreshTokenStr,
                user.getName()
        );
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        try {
            // Set up HTTP headers
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(request.getIdToken());
            HttpEntity<String> entity = new HttpEntity<>("", headers);

            // Call Google auth
            ResponseEntity<Map> response = restTemplate.exchange(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    HttpMethod.GET,
                    entity,
                    Map.class
            );

            // Check response and token validity
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map<String, Object> payload = response.getBody();

                String email = (String) payload.get("email");
                String name = (String) payload.get("name");

                // Find user, otherwise register him
                User user = userRepository.findByEmail(email).orElseGet(() -> {
                    // Random password since user will always log in via Google
                    String randomPassword = UUID.randomUUID().toString();
                    String hash = passwordEncoder.encode(randomPassword);
                    User newUser = new User(email, hash, name);
                    return userRepository.save(newUser);
                });

                // Generate tokens as for standard user
                String accessToken = jwtService.generateToken(user.getEmail());
                String refreshTokenStr = UUID.randomUUID().toString();

                saveRefreshToken(user, refreshTokenStr, refreshExpiration);

                if (request.getToken() != null && !request.getToken().isBlank()) {
                    workspaceService.processInviteToken(user, request.getToken());
                }

                return new AuthResponse(
                        user.getId(),
                        user.getEmail(),
                        accessToken,
                        refreshTokenStr,
                        user.getName()
                );
            } else {
                throw new UnauthorizedException(); // Token is invalid
            }
        } catch (Exception e) {
            throw new UnauthorizedException(); // Verification failed
        }
    }

    @Transactional
    public void logout(String refreshToken) {
        String hashedToken = AuthUtils.hashToken(refreshToken);

        refreshTokenRepository.findByToken(hashedToken)
                .ifPresent(refreshTokenRepository::delete);
    }

    @Transactional(readOnly = true)
    public void validateResetToken(String token) {
        String hashedIncomingToken = AuthUtils.hashToken(token);

        PasswordResetToken resetToken = resetTokenRepository.findByToken(hashedIncomingToken)
                .orElseThrow(BadRequestException::new);

        if (resetToken.getExpiryDate().isBefore(Instant.now())) {
            throw new BadRequestException();
        }
    }

    @Transactional
    public void forgotPassword(ForgotPasswordRequest request) {
        userRepository.findByEmail(request.getEmail()).ifPresent(user -> {
            // Delete old unused reset tokens
            resetTokenRepository.deleteByUserId(user.getId());

            // Generate new token
            String tokenStr = UUID.randomUUID().toString();
            String hashedToken = AuthUtils.hashToken(tokenStr);

            PasswordResetToken resetToken = PasswordResetToken.builder()
                    .user(user)
                    .token(hashedToken)
                    .expiryDate(Instant.now().plusMillis(resetPasswordExpiration))
                    .build();
            resetTokenRepository.save(resetToken);

            String resetLink = frontendUrl + "/reset-password?token=" + tokenStr;
            emailService.sendPasswordResetEmail(user.getEmail(), resetLink);
        });
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        String hashedToken = AuthUtils.hashToken(request.getToken());

        PasswordResetToken resetToken = resetTokenRepository.findByToken(hashedToken)
                .orElseThrow(UnauthorizedException::new);

        if (resetToken.getExpiryDate().isBefore(Instant.now())) {
            resetTokenRepository.delete(resetToken);
            throw new UnauthorizedException();
        }

        User user = resetToken.getUser();
        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        resetTokenRepository.deleteByUserId(user.getId());
    }

    private void saveRefreshToken(User user, String token, long expirationMs) {
        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(AuthUtils.hashToken(token))
                .expiryDate(Instant.now().plusMillis(expirationMs))
                .build();
        refreshTokenRepository.save(refreshToken);
    }

    // Avoid rollback on UnauthorizedException -> expired token must be deleted
    @Transactional(noRollbackFor = UnauthorizedException.class)
    public AuthResponse refreshToken(RefreshTokenRequest request) {
        String hashedToken = AuthUtils.hashToken(request.getRefreshToken());

        RefreshToken refreshTokenEntity = refreshTokenRepository.findByToken(hashedToken)
                .orElseThrow(UnauthorizedException::new);

        if (refreshTokenEntity.getExpiryDate().isBefore(Instant.now())) {
            refreshTokenRepository.delete(refreshTokenEntity);
            throw new UnauthorizedException();
        }

        User user = refreshTokenEntity.getUser();

        refreshTokenRepository.delete(refreshTokenEntity);

        String newAccessToken = jwtService.generateToken(user.getEmail());
        String newRefreshTokenStr = UUID.randomUUID().toString();

        saveRefreshToken(user, newRefreshTokenStr, refreshExpiration);

        return new AuthResponse(
                user.getId(),
                user.getEmail(),
                newAccessToken,
                newRefreshTokenStr,
                user.getName()
        );
    }
}