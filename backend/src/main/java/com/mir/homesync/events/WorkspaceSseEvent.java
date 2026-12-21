package com.mir.homesync.events;

import java.util.List;
import java.util.UUID;

/**
 * Contract for domain events that broadcast a real-time SSE update to one or more workspaces.
 * Adding a new SSE event only requires implementing this interface (Open/Closed Principle).
 */
public interface WorkspaceSseEvent {

    List<UUID> getTargetWorkspaceIds();

    String getEventType();

    Object getPayload();

    /**
     * Explicit recipient list (used when workspace is already deleted).
     * When null, recipients are loaded from current workspace members plus {@link #getAdditionalRecipientIds()}.
     */
    default List<UUID> getExplicitRecipientIds() {
        return null;
    }

    /**
     * Extra recipient user IDs to notify in addition to current workspace members (e.g. removed members).
     */
    default List<UUID> getAdditionalRecipientIds() {
        return List.of();
    }
}
