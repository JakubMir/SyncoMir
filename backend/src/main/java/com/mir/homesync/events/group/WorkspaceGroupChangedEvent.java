package com.mir.homesync.events.group;

import com.mir.homesync.events.WorkspaceSseEvent;
import org.springframework.context.ApplicationEvent;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.UUID;

public class WorkspaceGroupChangedEvent extends ApplicationEvent implements WorkspaceSseEvent {

    private final UUID groupId;
    private final String action;
    private final List<UUID> recipientIds;

    public WorkspaceGroupChangedEvent(Object source, UUID groupId, String action, Collection<UUID> recipientIds) {
        super(source);
        this.groupId = groupId;
        this.action = action;
        this.recipientIds = recipientIds == null ? List.of() : recipientIds.stream().distinct().toList();
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of();
    }

    @Override
    public String getEventType() {
        return "GROUPS_CHANGED";
    }

    @Override
    public Object getPayload() {
        return Map.of("groupId", groupId, "action", action);
    }

    @Override
    public List<UUID> getExplicitRecipientIds() {
        return recipientIds;
    }

    public UUID getGroupId() {
        return groupId;
    }

    public String getAction() {
        return action;
    }
}
