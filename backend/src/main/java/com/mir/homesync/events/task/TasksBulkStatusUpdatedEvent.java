package com.mir.homesync.events.task;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;
import java.util.UUID;

@Getter
public class TasksBulkStatusUpdatedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final boolean completed;

    public TasksBulkStatusUpdatedEvent(Object source, UUID workspaceId, boolean completed) {
        super(source);
        this.workspaceId = workspaceId;
        this.completed = completed;
    }
}