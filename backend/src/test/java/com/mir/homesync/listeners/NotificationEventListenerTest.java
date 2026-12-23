package com.mir.homesync.listeners;

import com.mir.homesync.auth.EmailService;
import com.mir.homesync.events.UserDeletedEvent;
import com.mir.homesync.events.UserInvitedEvent;
import com.mir.homesync.events.UserRegisteredEvent;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.lang.reflect.Method;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class NotificationEventListenerTest {

    @Mock
    private EmailService emailService;

    @Test
    void handleUserInvitedEvent_calledTwiceSequentially_doesNotAccumulatePreviousToken() {
        NotificationEventListener listener = new NotificationEventListener(emailService, "http://localhost:5173");

        listener.handleUserInvitedEvent(new UserInvitedEvent("first@mail.com", "Home", "TOKEN-1", true));
        listener.handleUserInvitedEvent(new UserInvitedEvent("second@mail.com", "Home", "TOKEN-2", true));

        ArgumentCaptor<String> urlCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService, times(1)).sendWorkspaceInvite(eq("first@mail.com"), eq("Home"), urlCaptor.capture());
        verify(emailService, times(1)).sendWorkspaceInvite(eq("second@mail.com"), eq("Home"), urlCaptor.capture());

        List<String> urls = urlCaptor.getAllValues();
        assertThat(urls.get(0)).isEqualTo("http://localhost:5173/register?token=TOKEN-1");
        assertThat(urls.get(1)).isEqualTo("http://localhost:5173/register?token=TOKEN-2");
    }

    @Test
    void handleUserInvitedEvent_isAnnotatedWithTransactionalAfterCommit() throws NoSuchMethodException {
        Method method = NotificationEventListener.class.getMethod("handleUserInvitedEvent", UserInvitedEvent.class);
        TransactionalEventListener annotation = method.getAnnotation(TransactionalEventListener.class);

        assertThat(annotation).isNotNull();
        assertThat(annotation.phase()).isEqualTo(TransactionPhase.AFTER_COMMIT);
    }

    @Test
    void handleUserRegistered_sendsWelcomeEmailAndIsAfterCommit() throws NoSuchMethodException {
        NotificationEventListener listener = new NotificationEventListener(emailService, "https://syncomir.duckdns.org");

        listener.handleUserRegistered(new UserRegisteredEvent("new@mail.com", "Alice"));

        verify(emailService, times(1)).sendWelcomeEmail("new@mail.com", "Alice", "https://syncomir.duckdns.org");

        Method method = NotificationEventListener.class.getMethod("handleUserRegistered", UserRegisteredEvent.class);
        TransactionalEventListener annotation = method.getAnnotation(TransactionalEventListener.class);
        assertThat(annotation).isNotNull();
        assertThat(annotation.phase()).isEqualTo(TransactionPhase.AFTER_COMMIT);
    }

    @Test
    void handleUserDeleted_sendsAccountDeletedEmailAndIsAfterCommit() throws NoSuchMethodException {
        NotificationEventListener listener = new NotificationEventListener(emailService, "https://syncomir.duckdns.org");

        listener.handleUserDeleted(new UserDeletedEvent("bye@mail.com", "Bob"));

        verify(emailService, times(1)).sendAccountDeletedEmail("bye@mail.com", "Bob");

        Method method = NotificationEventListener.class.getMethod("handleUserDeleted", UserDeletedEvent.class);
        TransactionalEventListener annotation = method.getAnnotation(TransactionalEventListener.class);
        assertThat(annotation).isNotNull();
        assertThat(annotation.phase()).isEqualTo(TransactionPhase.AFTER_COMMIT);
    }
}
