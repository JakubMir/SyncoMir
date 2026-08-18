package com.mir.homesync.events.workspace;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceDeletedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final List<UUID> memberIds;

    public WorkspaceDeletedEvent(Object source, UUID workspaceId, List<UUID> memberIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.memberIds = memberIds;
    }
}