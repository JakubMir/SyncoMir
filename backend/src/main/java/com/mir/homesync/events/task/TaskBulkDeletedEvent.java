package com.mir.homesync.events.task;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;
import java.util.List;
import java.util.UUID;

@Getter
public class TaskBulkDeletedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final List<UUID> taskIds;

    public TaskBulkDeletedEvent(Object source, UUID workspaceId, List<UUID> taskIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.taskIds = taskIds;
    }
}