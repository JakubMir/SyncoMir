package com.mir.homesync.domain.workspace;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.AssertionsForClassTypes.assertThat;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;

class WorkspaceSseServiceTest {

    private WorkspaceSseService sseService;

    @BeforeEach
    void setUp() {
        sseService = new WorkspaceSseService();
    }

    @Test
    void shouldSubscribeUserSuccessfully() {
        UUID userId = UUID.randomUUID();
        SseEmitter emitter = sseService.subscribe(userId);

        assertThat(emitter).isNotNull();
    }
    /*void shouldSubscribeAndKeepEmitterInMap() {
        UUID userId = UUID.randomUUID();

        SseEmitter emitter = sseService.subscribe(userId);

        assertNotNull(emitter);
        // Check that Fat Event won't throw exception
        // Client isn't reading or Map is empty
        assertDoesNotThrow(() -> sseService.sendFatEventToUsers(List.of(userId), UUID.randomUUID(), "TASK_UPDATED", "dummy-payload"));
    }*/

    @Test
    void shouldBroadcastEventToUsers() {
        UUID user1 = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();
        UUID workspaceId = UUID.randomUUID();

        sseService.subscribe(user1);
        sseService.subscribe(user2);

        assertDoesNotThrow(() -> sseService.sendFatEventToUsers(List.of(user1, user2), workspaceId, "TASK_CREATED", "payload"));
    }
    /*void shouldNotThrowWhenSendingEventToEmptyWorkspace() {
        UUID emptyUserId = UUID.randomUUID();

        // Can't shut down thread when no one is online
        assertDoesNotThrow(() -> sseService.sendFatEventToUsers(List.of(emptyUserId), UUID.randomUUID(), "TASK_CREATED", "dummy"));
    }*/

    @Test
    void shouldHandleEmptyOrNullRecipientsGracefully() {
        UUID workspaceId = UUID.randomUUID();

        assertDoesNotThrow(() -> sseService.sendFatEventToUsers(null, workspaceId, "EVENT", "data"));
        assertDoesNotThrow(() -> sseService.sendFatEventToUsers(List.of(), workspaceId, "EVENT", "data"));
    }

    @Test
    void shouldSendKeepAlivePingSuccessfully() {
        assertDoesNotThrow(() -> sseService.sendKeepAlivePing());
    }

    @Test
    void sendFatEventToUsers_whenOneEmitterThrowsIllegalState_stillDeliversToOtherUsers() {
        UUID user1 = UUID.randomUUID();
        UUID user2 = UUID.randomUUID();
        UUID workspaceId = UUID.randomUUID();

        SseEmitter completedEmitter = sseService.subscribe(user1);
        completedEmitter.complete(); // triggers IllegalStateException on subsequent send
        sseService.subscribe(user2);

        assertDoesNotThrow(() -> sseService.sendFatEventToUsers(List.of(user1, user2), workspaceId, "TASK_UPDATED", "payload"));
    }

    @Test
    void disconnectUser_removesAllEmittersGracefully() {
        UUID userId = UUID.randomUUID();
        sseService.subscribe(userId);
        sseService.subscribe(userId);

        assertDoesNotThrow(() -> sseService.disconnectUser(userId));
        assertDoesNotThrow(() -> sseService.sendFatEventToUsers(List.of(userId), UUID.randomUUID(), "EVENT", "data"));
    }
}