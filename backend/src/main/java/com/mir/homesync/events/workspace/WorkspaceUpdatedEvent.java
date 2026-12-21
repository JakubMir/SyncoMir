package com.mir.homesync.events.workspace;

import com.mir.homesync.domain.workspace.dto.WorkspaceResponse;
import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceUpdatedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final WorkspaceResponse workspace;

    public WorkspaceUpdatedEvent(Object source, UUID workspaceId, WorkspaceResponse workspace) {
        super(source);
        this.workspaceId = workspaceId;
        this.workspace = workspace;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "WORKSPACE_UPDATED";
    }

    @Override
    public Object getPayload() {
        return workspace;
    }
}
