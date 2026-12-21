package com.mir.homesync.events.workspace;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceOwnerChangedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final UUID newOwnerId;

    public WorkspaceOwnerChangedEvent(Object source, UUID workspaceId, UUID newOwnerId) {
        super(source);
        this.workspaceId = workspaceId;
        this.newOwnerId = newOwnerId;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "WORKSPACE_OWNER_CHANGED";
    }

    @Override
    public Object getPayload() {
        return newOwnerId;
    }
}
