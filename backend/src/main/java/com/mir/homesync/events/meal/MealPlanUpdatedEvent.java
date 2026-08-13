package com.mir.homesync.events.meal;

import com.mir.homesync.domain.meal.dto.MealPlanResponse;
import com.mir.homesync.events.ActionType;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;
import java.util.UUID;

@Getter
public class MealPlanUpdatedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final MealPlanResponse mealPlan;
    private final ActionType actionType;

    public MealPlanUpdatedEvent(Object source, UUID workspaceId, MealPlanResponse mealPlan, ActionType actionType) {
        super(source);
        this.workspaceId = workspaceId;
        this.mealPlan = mealPlan;
        this.actionType = actionType;
    }
}