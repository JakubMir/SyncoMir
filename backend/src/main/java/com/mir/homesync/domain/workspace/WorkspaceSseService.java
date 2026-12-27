package com.mir.homesync.domain.workspace;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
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

    static final int MAX_CONNECTIONS_PER_USER = 10;

    private final Map<UUID, CopyOnWriteArrayList<SseEmitter>> emitters = new ConcurrentHashMap<>();

    public SseEmitter subscribe(UUID userId) {
        // Timeout 1 hour (3600000 ms) for client reconnect
        SseEmitter emitter = new SseEmitter(3600000L);
        List<SseEmitter> evicted = new ArrayList<>();

        // Use atomic compute() so subscribe never races with removeEmitter() and orphans an emitter
        emitters.compute(userId, (key, existing) -> {
            CopyOnWriteArrayList<SseEmitter> list = existing != null ? existing : new CopyOnWriteArrayList<>();
            while (list.size() >= MAX_CONNECTIONS_PER_USER) {
                evicted.add(list.removeFirst());
            }
            list.add(emitter);
            return list;
        });

        evicted.forEach(SseEmitter::complete);

        // Cleanup
        emitter.onCompletion(() -> removeEmitter(userId, emitter));
        emitter.onTimeout(() -> removeEmitter(userId, emitter));
        emitter.onError((e) -> removeEmitter(userId, emitter));

        try {
            // Nginx and proxy servers can close empty connection - INIT event fix
            emitter.send(SseEmitter.event().name("INIT").data("Connected user: " + userId));
        } catch (IOException | IllegalStateException e) {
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

            if (!deadEmitters.isEmpty()) {
                emitters.computeIfPresent(userId, (key, list) -> {
                    list.removeAll(deadEmitters);
                    return list.isEmpty() ? null : list;
                });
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
                    } catch (IOException | IllegalStateException e) {
                        // Catch IllegalStateException too so one closed emitter never aborts delivery to other recipients
                        removeEmitter(userId, emitter);
                    }
                }
            }
        });
    }

    public void disconnectUser(UUID userId) {
        CopyOnWriteArrayList<SseEmitter> userEmitters = emitters.remove(userId);
        if (userEmitters != null) {
            userEmitters.forEach(SseEmitter::complete);
        }
    }

    public void disconnectUserAfterCommit(UUID userId) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    disconnectUser(userId);
                }
            });
        } else {
            disconnectUser(userId);
        }
    }

    private void removeEmitter(UUID userId, SseEmitter emitter) {
        emitters.computeIfPresent(userId, (key, list) -> {
            list.remove(emitter);
            return list.isEmpty() ? null : list;
        });
    }
}