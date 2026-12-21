package com.mir.homesync.domain.meal;

import com.mir.homesync.domain.meal.dto.MealPlanRequest;
import com.mir.homesync.domain.meal.dto.MealPlanResponse;
import com.mir.homesync.domain.shopitem.ShopItemService;
import com.mir.homesync.domain.shopitem.dto.ShopItemRequest;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceAccessGuard;
import com.mir.homesync.events.ActionType;
import com.mir.homesync.events.meal.MealPlanUpdatedEvent;
import com.mir.homesync.events.meal.MealPlansBulkCreatedEvent;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
public class MealPlanService {

    private static final long MAX_DAILY_MEALS = 10L;

    private final MealPlanRepository mealPlanRepository;
    private final RecipeService recipeService;
    private final WorkspaceAccessGuard accessGuard;
    private final ShopItemService shopItemService;
    private final ApplicationEventPublisher eventPublisher;

    public MealPlanService(
            MealPlanRepository mealPlanRepository,
            RecipeService recipeService,
            WorkspaceAccessGuard accessGuard,
            ShopItemService shopItemService,
            ApplicationEventPublisher eventPublisher
    ) {
        this.mealPlanRepository = mealPlanRepository;
        this.recipeService = recipeService;
        this.accessGuard = accessGuard;
        this.shopItemService = shopItemService;
        this.eventPublisher = eventPublisher;
    }

    private void checkDayMealLimit(UUID workspaceId, MealPlan mealPlan, LocalDate newDate) {
        if (!mealPlan.getDate().equals(newDate)) {
            List<MealPlanRepository.DailyMealCount> dbCounts = mealPlanRepository
                    .countMealsByWorkspaceIdAndDateIn(workspaceId, Set.of(newDate));
            long targetDayCount = dbCounts.isEmpty() ? 0L : dbCounts.getFirst().getCount();
            if (targetDayCount >= MAX_DAILY_MEALS) {
                throw new BadRequestException();
            }
        }
    }

    @Transactional(readOnly = true)
    public List<MealPlan> getWorkspaceMealPlans(UUID workspaceId, LocalDate startDate, LocalDate endDate, UUID currentUserId) {
        accessGuard.requireMember(workspaceId, currentUserId);
        return mealPlanRepository.findByWorkspaceAndDateRange(workspaceId, startDate, endDate);
    }

    @Transactional
    public List<MealPlan> createMealPlans(UUID workspaceId, MealPlanRequest request, UUID currentUserId) {
        Workspace workspace = accessGuard.getWorkspaceForMember(workspaceId, currentUserId);

        // Fetch existing meal counts for all requested dates in a single query
        List<MealPlanRepository.DailyMealCount> dbCounts = mealPlanRepository
                .countMealsByWorkspaceIdAndDateIn(workspaceId, request.getDates());
        Map<LocalDate, Long> existingMealsPerDay = dbCounts.stream()
                .collect(Collectors.toMap(
                        MealPlanRepository.DailyMealCount::getDate,
                        MealPlanRepository.DailyMealCount::getCount
                ));

        // Validate daily meal limit for each requested date
        for (LocalDate date : request.getDates()) {
            long dbCount = existingMealsPerDay.getOrDefault(date, 0L);
            if (1L + dbCount > MAX_DAILY_MEALS) {
                throw new BadRequestException();
            }
        }

        Recipe recipe = resolveRecipeOrValidateCustomName(workspaceId, request, currentUserId);

        List<MealPlan> plansToSave = new ArrayList<>();
        // Multi-Date picker dates (batch cooking)
        for (LocalDate date : request.getDates()) {
            MealPlan plan = new MealPlan(workspace, date);
            if (recipe != null) {
                plan.setRecipe(recipe);
                // Fallback name kept if recipe is later deleted
                plan.setCustomName(recipe.getName());
            } else {
                plan.setCustomName(request.getCustomName());
            }
            plansToSave.add(plan);
        }

        List<MealPlan> savedPlans = mealPlanRepository.saveAllAndFlush(plansToSave);

        List<MealPlanResponse> responses = savedPlans.stream().map(MealPlanResponse::new).toList();
        eventPublisher.publishEvent(new MealPlansBulkCreatedEvent(this, workspaceId, responses));

        return savedPlans;
    }

    @Transactional
    public MealPlan updateMealPlan(UUID workspaceId, UUID mealPlanId, MealPlanRequest request, UUID currentUserId) {
        accessGuard.requireMember(workspaceId, currentUserId);

        MealPlan mealPlan = mealPlanRepository.findByIdAndWorkspaceId(mealPlanId, workspaceId)
                .orElseThrow(NotFoundException::new);

        if (request.getDates() == null || request.getDates().isEmpty()) {
            throw new BadRequestException();
        }

        LocalDate newDate = request.getDates().iterator().next();
        checkDayMealLimit(workspaceId, mealPlan, newDate);

        Recipe recipe = resolveRecipeOrValidateCustomName(workspaceId, request, currentUserId);

        mealPlan.setDate(newDate);
        mealPlan.setRecipe(recipe);
        mealPlan.setCustomName(recipe != null ? recipe.getName() : request.getCustomName());

        MealPlan updated = mealPlanRepository.saveAndFlush(mealPlan);

        eventPublisher.publishEvent(new MealPlanUpdatedEvent(this, workspaceId, new MealPlanResponse(updated), ActionType.UPDATED));
        return updated;
    }

    @Transactional
    public MealPlan updateMealPlanDate(UUID workspaceId, UUID mealPlanId, LocalDate newDate, UUID currentUserId) {
        accessGuard.requireMember(workspaceId, currentUserId);

        MealPlan mealPlan = mealPlanRepository.findByIdAndWorkspaceId(mealPlanId, workspaceId)
                .orElseThrow(NotFoundException::new);

        checkDayMealLimit(workspaceId, mealPlan, newDate);

        mealPlan.setDate(newDate);
        MealPlan updated = mealPlanRepository.saveAndFlush(mealPlan);

        eventPublisher.publishEvent(new MealPlanUpdatedEvent(this, workspaceId, new MealPlanResponse(updated), ActionType.UPDATED));
        return updated;
    }

    @Transactional
    public void deleteMealPlan(UUID workspaceId, UUID mealPlanId, UUID currentUserId) {
        accessGuard.requireMember(workspaceId, currentUserId);

        MealPlan mealPlan = mealPlanRepository.findByIdAndWorkspaceId(mealPlanId, workspaceId)
                .orElseThrow(NotFoundException::new);

        MealPlanResponse responsePayload = new MealPlanResponse(mealPlan);
        mealPlanRepository.delete(mealPlan);

        eventPublisher.publishEvent(new MealPlanUpdatedEvent(this, workspaceId, responsePayload, ActionType.DELETED));
    }

    @Transactional
    public void importRecipeToShopList(UUID workspaceId, UUID recipeId, UUID currentUserId) {
        accessGuard.requireMember(workspaceId, currentUserId);

        Recipe recipe = recipeService.resolveAccessibleRecipe(workspaceId, recipeId, currentUserId);

        // Amount is stored in description to avoid short title length limits in DB
        List<ShopItemRequest> requests = recipe.getIngredients().stream()
                .map(ing -> new ShopItemRequest(ing.getName(), ing.getAmount(), false, null))
                .toList();

        if (requests.isEmpty()) {
            return;
        }

        shopItemService.createItemsBulk(workspaceId, requests, currentUserId);
    }

    private Recipe resolveRecipeOrValidateCustomName(UUID workspaceId, MealPlanRequest request, UUID currentUserId) {
        if (request.getRecipeId() != null) {
            return recipeService.resolveAccessibleRecipe(workspaceId, request.getRecipeId(), currentUserId);
        }
        if (request.getCustomName() == null || request.getCustomName().isBlank()) {
            throw new BadRequestException(); // Custom name is mandatory if recipe is absent
        }
        return null;
    }
}
