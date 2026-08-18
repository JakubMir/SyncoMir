package com.mir.homesync.events.workspace;

import com.mir.homesync.domain.workspace.dto.WorkspaceResponse;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.UUID;

@Getter
public class WorkspaceUpdatedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final WorkspaceResponse workspace;

    public WorkspaceUpdatedEvent(Object source, UUID workspaceId, WorkspaceResponse workspace) {
        super(source);
        this.workspaceId = workspaceId;
        this.workspace = workspace;
    }
}