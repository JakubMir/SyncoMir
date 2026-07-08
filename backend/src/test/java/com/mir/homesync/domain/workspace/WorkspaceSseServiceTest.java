package com.mir.homesync.domain.workspace;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertNotNull;

class WorkspaceSseServiceTest {

    private WorkspaceSseService sseService;

    @BeforeEach
    void setUp() {
        sseService = new WorkspaceSseService();
    }

    @Test
    void shouldSubscribeAndKeepEmitterInMap() {
        UUID workspaceId = UUID.randomUUID();

        SseEmitter emitter = sseService.subscribe(workspaceId);

        assertNotNull(emitter);
        // Check that Fat Event won't throw exception
        // Client isn't reading or Map is empty
        assertDoesNotThrow(() -> sseService.sendFatEvent(workspaceId, "TASK_UPDATED", "dummy-payload"));
    }

    @Test
    void shouldNotThrowWhenSendingEventToEmptyWorkspace() {
        UUID emptyWorkspaceId = UUID.randomUUID();

        // Can't shut down thread when no one is online
        assertDoesNotThrow(() -> sseService.sendFatEvent(emptyWorkspaceId, "TASK_CREATED", "dummy"));
    }
}