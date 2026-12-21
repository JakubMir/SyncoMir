package com.mir.homesync.events.task;

import com.mir.homesync.domain.task.dto.TaskResponse;
import com.mir.homesync.events.ActionType;
import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class TaskUpdatedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final TaskResponse task;
    private final ActionType actionType;

    public TaskUpdatedEvent(Object source, UUID workspaceId, TaskResponse task, ActionType actionType) {
        super(source);
        this.workspaceId = workspaceId;
        this.task = task;
        this.actionType = actionType;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "TASK_" + actionType.name();
    }

    @Override
    public Object getPayload() {
        return task;
    }
}
