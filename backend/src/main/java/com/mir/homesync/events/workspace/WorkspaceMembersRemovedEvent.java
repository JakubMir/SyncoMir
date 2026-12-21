package com.mir.homesync.events.workspace;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceMembersRemovedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final List<UUID> removedUserIds;

    public WorkspaceMembersRemovedEvent(Object source, UUID workspaceId, List<UUID> removedUserIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.removedUserIds = removedUserIds;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "MEMBERS_REMOVED";
    }

    @Override
    public Object getPayload() {
        return removedUserIds;
    }

    @Override
    public List<UUID> getAdditionalRecipientIds() {
        return removedUserIds;
    }
}
