package com.mir.homesync.listeners;

import com.mir.homesync.auth.EmailService;
import com.mir.homesync.events.UserInvitedEvent;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.event.EventListener;
import org.springframework.mail.MailException;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Slf4j
@Component
public class NotificationEventListener {
    private final EmailService emailService;

    public NotificationEventListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @Value("${homesync.cors.allowed-origins}")
    String inviteUrl;

    @Async
    @EventListener
    public void handleUserInvitedEvent(UserInvitedEvent event) {
        // TODO handle event and errors
        try {
            if (event.isNewUser()) {
                inviteUrl += "/register?token=" + event.getInviteToken();
                log.info("SENDING E-MAIL TO {}: You have been invited to workspace  '{}'. Register here: {}",
                        event.getEmail(), event.getWorkspaceName(), inviteUrl);

                emailService.sendWorkspaceInvite(event.getEmail(), event.getWorkspaceName(), inviteUrl);
            } else {
                log.info("SENDING PUSH NOTIFICATION TO {}: You have been added to workspace '{}'.",
                        event.getEmail(), event.getWorkspaceName());
            }
        } catch (MailException e) {
            log.error("Error while sending email", e);
        }
    }
}