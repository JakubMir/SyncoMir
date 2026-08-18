package com.mir.homesync.events.workspace;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.UUID;

@Getter
public class WorkspaceOwnerChangedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final UUID newOwnerId;

    public WorkspaceOwnerChangedEvent(Object source, UUID workspaceId, UUID newOwnerId) {
        super(source);
        this.workspaceId = workspaceId;
        this.newOwnerId = newOwnerId;
    }
}