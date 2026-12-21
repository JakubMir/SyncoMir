package com.mir.homesync.events.task;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class TaskBulkDeletedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final List<UUID> taskIds;

    public TaskBulkDeletedEvent(Object source, UUID workspaceId, List<UUID> taskIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.taskIds = taskIds;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "TASKS_BULK_DELETED";
    }

    @Override
    public Object getPayload() {
        return taskIds;
    }
}
