package com.mir.homesync.listeners;

import com.mir.homesync.auth.EmailService;
import com.mir.homesync.events.PasswordResetRequestedEvent;
import com.mir.homesync.events.UserDeletedEvent;
import com.mir.homesync.events.UserInvitedEvent;
import com.mir.homesync.events.UserRegisteredEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Slf4j
@Component
public class NotificationEventListener {
    private final EmailService emailService;
    private final String frontendUrl;

    public NotificationEventListener(
            EmailService emailService,
            @Value("${homesync.frontend-url:http://localhost:5173}") String frontendUrl
    ) {
        this.emailService = emailService;
        this.frontendUrl = frontendUrl;
    }

    // Send email only after DB transaction commits so rolled-back invites never send emails
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleUserInvitedEvent(UserInvitedEvent event) {
        try {
            if (event.isNewUser()) {
                String inviteLink = frontendUrl + "/register?token=" + event.getInviteToken();
                log.info("Sending workspace invite e-mail to {} for workspace '{}'",
                        event.getEmail(), event.getWorkspaceName());

                emailService.sendWorkspaceInvite(event.getEmail(), event.getWorkspaceName(), inviteLink);
            } else {
                log.info("User {} added to existing workspace '{}'",
                        event.getEmail(), event.getWorkspaceName());
            }
        } catch (MailException e) {
            log.error("Error while sending invite email to {}", event.getEmail(), e);
        }
    }

    // Send password reset email asynchronously after commit to avoid holding DB connections during SMTP I/O
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handlePasswordResetRequested(PasswordResetRequestedEvent event) {
        try {
            String resetLink = frontendUrl + "/reset-password?token=" + event.getResetToken();
            emailService.sendPasswordResetEmail(event.getEmail(), resetLink);
        } catch (MailException e) {
            log.error("Error while sending password reset email to {}", event.getEmail(), e);
        }
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleUserRegistered(UserRegisteredEvent event) {
        try {
            log.info("Sending welcome e-mail to {}", event.getEmail());
            emailService.sendWelcomeEmail(event.getEmail(), event.getName(), frontendUrl);
        } catch (MailException e) {
            log.error("Error while sending welcome email to {}", event.getEmail(), e);
        }
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleUserDeleted(UserDeletedEvent event) {
        try {
            log.info("Sending account deleted confirmation e-mail to {}", event.getEmail());
            emailService.sendAccountDeletedEmail(event.getEmail(), event.getName());
        } catch (MailException e) {
            log.error("Error while sending account deleted email to {}", event.getEmail(), e);
        }
    }
}