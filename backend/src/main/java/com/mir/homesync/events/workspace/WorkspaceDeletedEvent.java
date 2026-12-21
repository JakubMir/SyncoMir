package com.mir.homesync.events.workspace;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceDeletedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final List<UUID> memberIds;

    public WorkspaceDeletedEvent(Object source, UUID workspaceId, List<UUID> memberIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.memberIds = memberIds;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "WORKSPACE_DELETED";
    }

    @Override
    public Object getPayload() {
        return workspaceId;
    }

    @Override
    public List<UUID> getExplicitRecipientIds() {
        return memberIds;
    }
}
