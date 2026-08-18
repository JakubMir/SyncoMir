package com.mir.homesync.events.workspace;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceMembersRemovedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final List<UUID> removedUserIds;

    public WorkspaceMembersRemovedEvent(Object source, UUID workspaceId, List<UUID> removedUserIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.removedUserIds = removedUserIds;
    }
}