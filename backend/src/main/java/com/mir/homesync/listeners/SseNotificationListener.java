package com.mir.homesync.listeners;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.events.WorkspaceSseEvent;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Component
public class SseNotificationListener {

    private final WorkspaceSseService sseService;
    private final WorkspaceRepository workspaceRepository;

    public SseNotificationListener(WorkspaceSseService sseService, WorkspaceRepository workspaceRepository) {
        this.sseService = sseService;
        this.workspaceRepository = workspaceRepository;
    }

    private List<UUID> getWorkspaceMemberIds(UUID workspaceId) {
        return workspaceRepository.findByIdWithMembers(workspaceId)
                .map(ws -> ws.getMembers().stream().map(User::getId).toList())
                .orElse(List.of());
    }

    // Single polymorphic listener for all WorkspaceSseEvent implementations (Open/Closed Principle)
    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceSseEvent(WorkspaceSseEvent event) {
        List<UUID> explicitRecipients = event.getExplicitRecipientIds();
        List<UUID> additionalRecipients = event.getAdditionalRecipientIds();

        List<UUID> targetWorkspaceIds = event.getTargetWorkspaceIds();
        if (targetWorkspaceIds.isEmpty()) {
            if (explicitRecipients != null && !explicitRecipients.isEmpty()) {
                sseService.sendFatEventToUsers(
                        explicitRecipients,
                        null,
                        event.getEventType(),
                        event.getPayload()
                );
            }
            return;
        }

        for (UUID workspaceId : targetWorkspaceIds) {
            List<UUID> recipients;
            if (explicitRecipients != null) {
                recipients = explicitRecipients;
            } else if (!additionalRecipients.isEmpty()) {
                recipients = new ArrayList<>(getWorkspaceMemberIds(workspaceId));
                recipients.addAll(additionalRecipients);
            } else {
                recipients = getWorkspaceMemberIds(workspaceId);
            }

            sseService.sendFatEventToUsers(
                    recipients,
                    workspaceId,
                    event.getEventType(),
                    event.getPayload()
            );
        }
    }
}
