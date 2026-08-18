package com.mir.homesync.events.workspace;

import com.mir.homesync.domain.workspace.dto.WorkspaceMemberResponse;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class WorkspaceMembersAddedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final List<WorkspaceMemberResponse> addedMembers;

    public WorkspaceMembersAddedEvent(Object source, UUID workspaceId, List<WorkspaceMemberResponse> addedMembers) {
        super(source);
        this.workspaceId = workspaceId;
        this.addedMembers = addedMembers;
    }
}