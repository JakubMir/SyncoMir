package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.meal.MealPlan;
import com.mir.homesync.domain.meal.MealPlanRepository;
import com.mir.homesync.domain.meal.dto.MealPlanResponse;
import com.mir.homesync.domain.shopitem.ShopItemRepository;
import com.mir.homesync.domain.shopitem.dto.ShopItemResponse;
import com.mir.homesync.domain.task.TaskRepository;
import com.mir.homesync.domain.task.dto.TaskResponse;
import com.mir.homesync.domain.workspace.dto.WorkspaceOverviewResponse;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Service
public class WorkspaceOverviewFacade {

    private final WorkspaceRepository workspaceRepository;
    private final TaskRepository taskRepository;
    private final ShopItemRepository shopItemRepository;
    private final MealPlanRepository mealPlanRepository;

    public WorkspaceOverviewFacade(WorkspaceRepository workspaceRepository, TaskRepository taskRepository, ShopItemRepository shopItemRepository, MealPlanRepository mealPlanRepository) {
        this.workspaceRepository = workspaceRepository;
        this.taskRepository = taskRepository;
        this.shopItemRepository = shopItemRepository;
        this.mealPlanRepository = mealPlanRepository;
    }

    @Transactional(readOnly = true)
    public WorkspaceOverviewResponse getOverview(UUID workspaceId, LocalDate clientDate, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        LocalDate tomorrow = clientDate.plusDays(1);

        List<TaskResponse> tasks = taskRepository.findAllByWorkspaceIdSorted(workspaceId).stream().map(TaskResponse::new).toList();

        List<ShopItemResponse> shopItems = shopItemRepository.findAllByWorkspaceIdSorted(workspaceId).stream().map(ShopItemResponse::new).toList();

        List<MealPlan> mealPlans = mealPlanRepository.findByWorkspaceAndDateRange(workspaceId, clientDate, tomorrow);

        List<MealPlanResponse> todayMeals = mealPlans.stream().filter(m -> m.getDate().equals(clientDate)).map(MealPlanResponse::new).toList();

        List<MealPlanResponse> tomorrowMeals = mealPlans.stream().filter(m -> m.getDate().equals(tomorrow)).map(MealPlanResponse::new).toList();

        return new WorkspaceOverviewResponse(tasks, shopItems, todayMeals, tomorrowMeals);
    }
}