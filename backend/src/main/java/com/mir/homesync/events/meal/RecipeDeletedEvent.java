package com.mir.homesync.events.meal;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class RecipeDeletedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final List<UUID> workspaceIds;
    private final UUID recipeId;

    public RecipeDeletedEvent(Object source, List<UUID> workspaceIds, UUID recipeId) {
        super(source);
        this.workspaceIds = workspaceIds;
        this.recipeId = recipeId;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return workspaceIds;
    }

    @Override
    public String getEventType() {
        return "RECIPE_DELETED";
    }

    @Override
    public Object getPayload() {
        return recipeId;
    }
}
