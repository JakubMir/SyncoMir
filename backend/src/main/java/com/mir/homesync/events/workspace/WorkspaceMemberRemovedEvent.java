package com.mir.homesync.events.workspace;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.UUID;

@Getter
public class WorkspaceMemberRemovedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final UUID removedUserId;

    public WorkspaceMemberRemovedEvent(Object source, UUID workspaceId, UUID removedUserId) {
        super(source);
        this.workspaceId = workspaceId;
        this.removedUserId = removedUserId;
    }

}