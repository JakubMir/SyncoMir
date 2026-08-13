package com.mir.homesync.listeners;

import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.events.*;
import com.mir.homesync.events.meal.MealPlanUpdatedEvent;
import com.mir.homesync.events.meal.MealPlansBulkCreatedEvent;
import com.mir.homesync.events.meal.RecipeDeletedEvent;
import com.mir.homesync.events.meal.RecipeUpdatedMultiWorkspaceEvent;
import com.mir.homesync.events.shopitem.ShopItemBulkDeletedEvent;
import com.mir.homesync.events.shopitem.ShopItemUpdatedEvent;
import com.mir.homesync.events.shopitem.ShopItemsBulkCreatedEvent;
import com.mir.homesync.events.task.TaskBulkDeletedEvent;
import com.mir.homesync.events.task.TaskUpdatedEvent;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class SseNotificationListener {

    private final WorkspaceSseService sseService;

    public SseNotificationListener(WorkspaceSseService sseService) {
        this.sseService = sseService;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleTaskEvent(TaskUpdatedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "TASK_" + event.getActionType().name(),
                event.getTask()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBulkTaskDelete(TaskBulkDeletedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "TASKS_BULK_DELETED",
                event.getTaskIds()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceMemberRemove(WorkspaceMemberRemovedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "MEMBER_REMOVED",
                event.getRemovedUserId()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleShopItemEvent(ShopItemUpdatedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "SHOP_ITEM_" + event.getActionType().name(),
                event.getItem()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBulkShopItemsDelete(ShopItemBulkDeletedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "SHOP_ITEMS_BULK_DELETED",
                event.getShopItemIds()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleMealPlanEvent(MealPlanUpdatedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "MEAL_PLAN_" + event.getActionType().name(),
                event.getMealPlan()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleMealPlansBulkCreatedEvent(MealPlansBulkCreatedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "MEAL_PLANS_BULK_CREATED",
                event.getMealPlans()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBulkShopItemsCreated(ShopItemsBulkCreatedEvent event) {
        sseService.sendFatEvent(
                event.getWorkspaceId(),
                "SHOP_ITEMS_BULK_CREATED",
                event.getShopItems()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleRecipeUpdatedMultiWorkspace(RecipeUpdatedMultiWorkspaceEvent event) {
        sseService.sendFatEventToWorkspaces(
                event.getWorkspaceIds(),
                "RECIPE_UPDATED",
                event.getRecipeId()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleRecipeDeleted(RecipeDeletedEvent event) {
        sseService.sendFatEventToWorkspaces(
                event.getWorkspaceIds(),
                "RECIPE_DELETED",
                event.getRecipeId()
        );
    }
}