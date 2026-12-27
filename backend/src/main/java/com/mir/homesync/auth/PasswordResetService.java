package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.ForgotPasswordRequest;
import com.mir.homesync.auth.dto.ResetPasswordRequest;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.events.PasswordResetRequestedEvent;
import com.mir.homesync.utils.exceptions.BadRequestException;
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
public class PasswordResetService {

    private final UserRepository userRepository;
    private final PasswordResetTokenRepository resetTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final WorkspaceSseService workspaceSseService;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${homesync.jwt.reset-password-expiration}")
    private long resetPasswordExpiration;

    public PasswordResetService(
            UserRepository userRepository,
            PasswordResetTokenRepository resetTokenRepository,
            RefreshTokenRepository refreshTokenRepository,
            PasswordEncoder passwordEncoder,
            WorkspaceSseService workspaceSseService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.userRepository = userRepository;
        this.resetTokenRepository = resetTokenRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.workspaceSseService = workspaceSseService;
        this.eventPublisher = eventPublisher;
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
        String normalizedEmail = EmailNormalizer.normalize(request.getEmail());
        userRepository.findByEmail(normalizedEmail).ifPresent(user -> {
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

            // Publish event so email is sent asynchronously after transaction commit
            eventPublisher.publishEvent(new PasswordResetRequestedEvent(user.getEmail(), tokenStr));
        });
    }

    // Avoid rollback on UnauthorizedException so expired reset token deletion persists
    @Transactional(noRollbackFor = UnauthorizedException.class)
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
        // Completing a password reset via emailed link proves ownership of the email address
        user.setEmailVerified(true);
        userRepository.save(user);

        // Invalidate remaining reset tokens, revoke all active sessions, and disconnect live SSE streams
        resetTokenRepository.deleteByUserId(user.getId());
        refreshTokenRepository.deleteByUser_Id(user.getId());
        workspaceSseService.disconnectUserAfterCommit(user.getId());
    }
}
