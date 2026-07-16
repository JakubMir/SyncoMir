package com.mir.homesync.events.task;

import com.mir.homesync.domain.task.dto.TaskResponse;
import com.mir.homesync.events.ActionType;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;
import java.util.UUID;

@Getter
public class TaskUpdatedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final TaskResponse task;
    private final ActionType actionType;

    public TaskUpdatedEvent(Object source, UUID workspaceId, TaskResponse task, ActionType actionType) {
        super(source);
        this.workspaceId = workspaceId;
        this.task = task;
        this.actionType = actionType;
    }

}