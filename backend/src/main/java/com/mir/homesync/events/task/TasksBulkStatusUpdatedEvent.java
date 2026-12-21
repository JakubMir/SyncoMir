package com.mir.homesync.events.task;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Getter
public class TasksBulkStatusUpdatedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final boolean completed;

    public TasksBulkStatusUpdatedEvent(Object source, UUID workspaceId, boolean completed) {
        super(source);
        this.workspaceId = workspaceId;
        this.completed = completed;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "TASKS_STATUS_UPDATED";
    }

    @Override
    public Object getPayload() {
        return Map.of("completed", completed);
    }
}
