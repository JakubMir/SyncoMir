package com.mir.homesync.auth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailService {

    private final JavaMailSender mailSender;
    private final String fromAddress;

    public EmailService(
            JavaMailSender mailSender,
            @Value("${homesync.mail.from:noreply@syncomir.local}") String fromAddress
    ) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
    }

    public void sendPasswordResetEmail(String to, String resetLink) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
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
        message.setFrom(fromAddress);
        message.setTo(to);
        message.setSubject("SyncoMir - Invitation");
        message.setText("Hello,\n\n" +
                "You have been invited to workspace " + workspaceName + ". Click the link below to register:\n" +
                inviteUrl + "\n\n" +
                "This link will expire in 7 days.");

        mailSender.send(message);
    }

    public void sendWelcomeEmail(String to, String name, String appUrl) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(to);
        message.setSubject("Welcome to SyncoMir!");
        message.setText("Hello " + name + ",\n\n" +
                "Welcome to SyncoMir! Your account has been created and is ready to use.\n" +
                "You can start organizing your shared tasks, shopping lists, and meal plans here:\n" +
                appUrl + "\n\n" +
                "If you didn't create this account, you can delete it anytime in Account Settings.");

        mailSender.send(message);
    }

    public void sendAccountDeletedEmail(String to, String name) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(fromAddress);
        message.setTo(to);
        message.setSubject("SyncoMir - Account Deleted");
        message.setText("Hello " + name + ",\n\n" +
                "This email confirms that your SyncoMir account and all associated personal data have been permanently deleted.\n\n" +
                "Thank you for trying SyncoMir. You are always welcome to create a new account anytime.");

        mailSender.send(message);
    }
}