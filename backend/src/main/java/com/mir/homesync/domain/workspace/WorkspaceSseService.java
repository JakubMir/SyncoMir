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

    public SseEmitter subscribe(UUID workspaceId) {
        // Timeout 1 hour (3600000 ms) for client reconnect
        SseEmitter emitter = new SseEmitter(3600000L);

        emitters.computeIfAbsent(workspaceId, k -> new CopyOnWriteArrayList<>()).add(emitter);

        // Cleanup
        emitter.onCompletion(() -> removeEmitter(workspaceId, emitter));
        emitter.onTimeout(() -> removeEmitter(workspaceId, emitter));
        emitter.onError((e) -> removeEmitter(workspaceId, emitter));

        try {
            // Nginx and proxy servers can close empty connection - INIT event fix
            emitter.send(SseEmitter.event().name("INIT").data("Connected to " + workspaceId));
        } catch (IOException e) {
            removeEmitter(workspaceId, emitter);
        }

        return emitter;
    }

    @Scheduled(fixedRate = 15000)
    public void sendKeepAlivePing() {
        emitters.forEach((workspaceId, workspaceEmitters) -> {
            List<SseEmitter> deadEmitters = new ArrayList<>();

            workspaceEmitters.forEach(emitter -> {
                try {
                    emitter.send(SseEmitter.event().comment("keep-alive"));
                } catch (Exception e) {
                    deadEmitters.add(emitter);
                }
            });

            workspaceEmitters.removeAll(deadEmitters);
            if (workspaceEmitters.isEmpty()) {
                emitters.remove(workspaceId);
            }
        });
    }

    public void sendFatEvent(UUID workspaceId, String eventName, Object payload) {
        CopyOnWriteArrayList<SseEmitter> workspaceEmitters = emitters.get(workspaceId);
        if (workspaceEmitters != null) {
            for (SseEmitter emitter : workspaceEmitters) {
                try {
                    emitter.send(SseEmitter.event().name(eventName).data(payload));
                } catch (IOException e) {
                    emitter.completeWithError(e);
                    removeEmitter(workspaceId, emitter);
                }
            }
        }
    }

    public void sendFatEventToWorkspaces(List<UUID> workspaceIds, String eventName, Object payload) {
        if (workspaceIds == null || workspaceIds.isEmpty()) {
            return;
        }
        workspaceIds.parallelStream().forEach(workspaceId ->
                sendFatEvent(workspaceId, eventName, payload)
        );
    }

    private void removeEmitter(UUID workspaceId, SseEmitter emitter) {
        CopyOnWriteArrayList<SseEmitter> workspaceEmitters = emitters.get(workspaceId);
        if (workspaceEmitters != null) {
            workspaceEmitters.remove(emitter);
            if (workspaceEmitters.isEmpty()) {
                emitters.remove(workspaceId);
            }
        }
    }
}