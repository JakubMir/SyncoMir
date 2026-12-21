package com.mir.homesync.events.meal;

import com.mir.homesync.domain.meal.dto.MealPlanResponse;
import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class MealPlansBulkCreatedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final List<MealPlanResponse> mealPlans;

    public MealPlansBulkCreatedEvent(Object source, UUID workspaceId, List<MealPlanResponse> mealPlans) {
        super(source);
        this.workspaceId = workspaceId;
        this.mealPlans = mealPlans;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "MEAL_PLANS_BULK_CREATED";
    }

    @Override
    public Object getPayload() {
        return mealPlans;
    }
}
