package com.mir.homesync.auth;

import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;

    public EmailService(JavaMailSender mailSender) {
        this.mailSender = mailSender;
    }

    public void sendPasswordResetEmail(String to, String resetLink) {
        SimpleMailMessage message = new SimpleMailMessage();
        // Mailtrap template TODO change for production
        message.setFrom("noreply@syncomir.local");
        message.setTo(to);
        message.setSubject("SyncoMir - Password Reset Request");
        message.setText("Hello,\n\n" +
                "You have requested to reset your password. Click the link below to set a new one:\n" +
                resetLink + "\n\n" +
                "This link will expire in 15 minutes.\n" +
                "If you didn't request this, please ignore this email.");

        mailSender.send(message);
    }

    public void sendWorkspaceInvite(String to, String workspaceName, String inviteUrl) {
        SimpleMailMessage message = new SimpleMailMessage();
        // Mailtrap template TODO change for production
        message.setFrom("noreply@syncomir.local");
        message.setTo(to);
        message.setSubject("SyncoMir - Invitation");
        message.setText("Hello,\n\n" +
                "You have been invited to workspace " + workspaceName + ". Click the link below to register:\n" +
                inviteUrl + "\n\n" +
                "This link will expire in 7 days.");

        mailSender.send(message);
    }
}