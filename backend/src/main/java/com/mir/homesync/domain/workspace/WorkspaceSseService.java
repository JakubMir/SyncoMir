package com.mir.homesync.domain.workspace;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.CopyOnWriteArrayList;

@Service
public class WorkspaceSseService {

    private final Map<UUID, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseEmitter subscribe(UUID userId) {
        // Timeout 1 hour (3600000 ms) for client reconnect
        SseEmitter emitter = new SseEmitter(3600000L);

        emitters.computeIfAbsent(userId, k -> new CopyOnWriteArrayList<>()).add(emitter);

        // Cleanup
        emitter.onCompletion(() -> removeEmitter(userId, emitter));
        emitter.onTimeout(() -> removeEmitter(userId, emitter));
        emitter.onError((e) -> removeEmitter(userId, emitter));

        try {
            // Nginx and proxy servers can close empty connection - INIT event fix
            emitter.send(SseEmitter.event().name("INIT").data("Connected user: " + userId));
        } catch (IOException e) {
            removeEmitter(userId, emitter);
        }

        return emitter;
    }

    @Scheduled(fixedRate = 15000)
    public void sendKeepAlivePing() {
        emitters.forEach((userId, userEmitters) -> {
            List<SseEmitter> deadEmitters = new ArrayList<>();

            userEmitters.forEach(emitter -> {
                try {
                    emitter.send(SseEmitter.event().comment("keep-alive"));
                } catch (Exception e) {
                    deadEmitters.add(emitter);
                }
            });

            userEmitters.removeAll(deadEmitters);
            if (userEmitters.isEmpty()) {
                emitters.remove(userId);
            }
        });
    }

    // Wrapper for frontend to identify workspace source of event
    private record SsePayload(UUID workspaceId, Object data) {}

    public void sendFatEventToUsers(List<UUID> userIds, UUID workspaceId, String eventName, Object payload) {
        if (userIds == null || userIds.isEmpty()) {
            return;
        }

        SsePayload ssePayload = new SsePayload(workspaceId, payload);

        userIds.forEach(userId -> {
            CopyOnWriteArrayList<SseEmitter> userEmitters = emitters.get(userId);
            if (userEmitters != null) {
                for (SseEmitter emitter : userEmitters) {
                    try {
                        emitter.send(SseEmitter.event().name(eventName).data(ssePayload));
                    } catch (IOException e) {
                        emitter.completeWithError(e);
                        removeEmitter(userId, emitter);
                    }
                }
            }
        });
    }

    private void removeEmitter(UUID userId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> userEmitters = emitters.get(userId);
        if (userEmitters != null) {
            userEmitters.remove(emitter);
            if (userEmitters.isEmpty()) {
                emitters.remove(userId);
            }
        }
    }
}