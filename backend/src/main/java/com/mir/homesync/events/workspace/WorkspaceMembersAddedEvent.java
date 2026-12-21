package com.mir.homesync.events.workspace;

import com.mir.homesync.domain.workspace.dto.WorkspaceMemberResponse;
import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceMembersAddedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final List<WorkspaceMemberResponse> addedMembers;

    public WorkspaceMembersAddedEvent(Object source, UUID workspaceId, List<WorkspaceMemberResponse> addedMembers) {
        super(source);
        this.workspaceId = workspaceId;
        this.addedMembers = addedMembers;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "MEMBERS_ADDED";
    }

    @Override
    public Object getPayload() {
        return addedMembers;
    }
}
