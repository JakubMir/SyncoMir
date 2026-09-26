package com.mir.homesync.listeners;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.events.meal.MealPlanUpdatedEvent;
import com.mir.homesync.events.meal.MealPlansBulkCreatedEvent;
import com.mir.homesync.events.meal.RecipeDeletedEvent;
import com.mir.homesync.events.meal.RecipeUpdatedMultiWorkspaceEvent;
import com.mir.homesync.events.shopitem.ShopItemBulkDeletedEvent;
import com.mir.homesync.events.shopitem.ShopItemUpdatedEvent;
import com.mir.homesync.events.shopitem.ShopItemsBulkCreatedEvent;
import com.mir.homesync.events.shopitem.ShopItemsBulkStatusUpdatedEvent;
import com.mir.homesync.events.task.TaskBulkDeletedEvent;
import com.mir.homesync.events.task.TaskUpdatedEvent;
import com.mir.homesync.events.task.TasksBulkStatusUpdatedEvent;
import com.mir.homesync.events.workspace.*;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
public class SseNotificationListener {

    private final WorkspaceSseService sseService;
    private final WorkspaceRepository workspaceRepository;

    public SseNotificationListener(WorkspaceSseService sseService, WorkspaceRepository workspaceRepository) {
        this.sseService = sseService;
        this.workspaceRepository = workspaceRepository;
    }

    private List<UUID> getWorkspaceMemberIds(UUID workspaceId) {
        return workspaceRepository.findByIdWithMembers(workspaceId)
                .map(ws -> ws.getMembers().stream().map(User::getId).toList())
                .orElse(List.of());
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleTaskEvent(TaskUpdatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "TASK_" + event.getActionType().name(),
                event.getTask()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleTasksBulkStatus(TasksBulkStatusUpdatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "TASKS_STATUS_UPDATED",
                Map.of("completed", event.isCompleted())
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBulkTaskDelete(TaskBulkDeletedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "TASKS_BULK_DELETED",
                event.getTaskIds()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceMemberRemove(WorkspaceMemberRemovedEvent event) {
        List<UUID> recipients = new ArrayList<>(getWorkspaceMemberIds(event.getWorkspaceId()));
        recipients.add(event.getRemovedUserId());

        sseService.sendFatEventToUsers(
                recipients,
                event.getWorkspaceId(),
                "MEMBER_REMOVED",
                event.getRemovedUserId()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceUpdated(WorkspaceUpdatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "WORKSPACE_UPDATED",
                event.getWorkspace()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceDeleted(WorkspaceDeletedEvent event) {
        sseService.sendFatEventToUsers(
                event.getMemberIds(),
                event.getWorkspaceId(),
                "WORKSPACE_DELETED",
                event.getWorkspaceId()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceMembersAdded(WorkspaceMembersAddedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "MEMBERS_ADDED",
                event.getAddedMembers()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceMembersRemoved(WorkspaceMembersRemovedEvent event) {
        List<UUID> recipients = new ArrayList<>(getWorkspaceMemberIds(event.getWorkspaceId()));
        recipients.addAll(event.getRemovedUserIds());

        sseService.sendFatEventToUsers(
                recipients,
                event.getWorkspaceId(),
                "MEMBERS_REMOVED",
                event.getRemovedUserIds()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleWorkspaceOwnerChanged(WorkspaceOwnerChangedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "WORKSPACE_OWNER_CHANGED",
                event.getNewOwnerId()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleShopItemEvent(ShopItemUpdatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "SHOP_ITEM_" + event.getActionType().name(),
                event.getItem()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBulkShopItemsDelete(ShopItemBulkDeletedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "SHOP_ITEMS_BULK_DELETED",
                event.getShopItemIds()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleShopItemsBulkStatus(ShopItemsBulkStatusUpdatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "SHOP_ITEMS_STATUS_UPDATED",
                Map.of("isBought", event.isBought())
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleMealPlanEvent(MealPlanUpdatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "MEAL_PLAN_" + event.getActionType().name(),
                event.getMealPlan()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleMealPlansBulkCreatedEvent(MealPlansBulkCreatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "MEAL_PLANS_BULK_CREATED",
                event.getMealPlans()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleBulkShopItemsCreated(ShopItemsBulkCreatedEvent event) {
        sseService.sendFatEventToUsers(
                getWorkspaceMemberIds(event.getWorkspaceId()),
                event.getWorkspaceId(),
                "SHOP_ITEMS_BULK_CREATED",
                event.getShopItems()
        );
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleRecipeUpdatedMultiWorkspace(RecipeUpdatedMultiWorkspaceEvent event) {
        for (UUID wsId : event.getWorkspaceIds()) {
            sseService.sendFatEventToUsers(
                    getWorkspaceMemberIds(wsId),
                    wsId,
                    "RECIPE_UPDATED",
                    event.getRecipeId()
            );
        }
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void handleRecipeDeleted(RecipeDeletedEvent event) {
        for (UUID wsId : event.getWorkspaceIds()) {
            sseService.sendFatEventToUsers(
                    getWorkspaceMemberIds(wsId),
                    wsId,
                    "RECIPE_DELETED",
                    event.getRecipeId()
            );
        }
    }
}