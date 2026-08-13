package com.mir.homesync.events.meal;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class RecipeDeletedEvent extends ApplicationEvent {
    private final List<UUID> workspaceIds;
    private final UUID recipeId;

    public RecipeDeletedEvent(Object source, List<UUID> workspaceIds, UUID recipeId) {
        super(source);
        this.workspaceIds = workspaceIds;
        this.recipeId = recipeId;
    }
}