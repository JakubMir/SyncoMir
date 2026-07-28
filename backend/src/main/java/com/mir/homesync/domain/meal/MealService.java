package com.mir.homesync.domain.meal;

import com.mir.homesync.domain.meal.dto.MealPlanRequest;
import com.mir.homesync.domain.meal.dto.RecipeRequest;
import com.mir.homesync.domain.meal.dto.RecipeResponse;
import com.mir.homesync.domain.shopitem.ShopItemService;
import com.mir.homesync.domain.shopitem.dto.ShopItemRequest;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
public class MealService {

    private final RecipeRepository recipeRepository;
    private final MealPlanRepository mealPlanRepository;
    private final WorkspaceRepository workspaceRepository;
    private final UserRepository userRepository;
    private final ShopItemService shopItemService;

    public MealService(RecipeRepository recipeRepository, MealPlanRepository mealPlanRepository, WorkspaceRepository workspaceRepository, UserRepository userRepository, ShopItemService shopItemService) {
        this.recipeRepository = recipeRepository;
        this.mealPlanRepository = mealPlanRepository;
        this.workspaceRepository = workspaceRepository;
        this.userRepository = userRepository;
        this.shopItemService = shopItemService;
    }

    @Transactional
    public Recipe createRecipe(RecipeRequest request, UUID currentUserId) {
        User author = userRepository.findById(currentUserId).orElseThrow(NotFoundException::new);
        Recipe recipe = new Recipe(request.getName(), author);

        for (RecipeRequest.RecipeIngredientDto dto : request.getIngredients()) {
            recipe.addIngredient(new RecipeIngredient(dto.getName(), dto.getAmount()));
        }
        return recipeRepository.save(recipe);
    }

    @Transactional(readOnly = true)
    public List<Recipe> getUserRecipes(UUID currentUserId) {
        return recipeRepository.findAllByAuthorIdOrderByNameAsc(currentUserId);
    }

    @Transactional(readOnly = true)
    public RecipeResponse getRecipeById(UUID recipeId, UUID currentUserId) {
        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);

        boolean isAuthor = recipe.getAuthor().getId().equals(currentUserId);
        boolean isSharedWithMe = mealPlanRepository.isRecipeUsedInUserWorkspaces(recipeId, currentUserId);

        if (!isAuthor && !isSharedWithMe) {
            throw new ForbiddenException(); // Prevent getting foreign recipes
        }

        return new RecipeResponse(recipe);
    }

    @Transactional
    public Recipe updateRecipe(UUID recipeId, RecipeRequest request, UUID currentUserId) {
        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        if (!recipe.getAuthor().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }

        recipe.setName(request.getName());

        // Orphan removal deletes old ingredients and replaces them with new ones
        recipe.getIngredients().clear();
        for (RecipeRequest.RecipeIngredientDto dto : request.getIngredients()) {
            recipe.addIngredient(new RecipeIngredient(dto.getName(), dto.getAmount()));
        }

        return recipe;
    }

    @Transactional
    public void deleteRecipe(UUID recipeId, UUID currentUserId) {
        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        if (!recipe.getAuthor().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }
        recipeRepository.delete(recipe);
    }

    @Transactional(readOnly = true)
    public List<MealPlan> getWorkspaceMealPlans(UUID workspaceId, LocalDate startDate, LocalDate endDate, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }
        return mealPlanRepository.findByWorkspaceAndDateRange(workspaceId, startDate, endDate);
    }

    @Transactional
    public List<MealPlan> createMealPlans(UUID workspaceId, MealPlanRequest request, UUID currentUserId) {
        Workspace workspace = workspaceRepository.findByIdAndMemberId(workspaceId, currentUserId).orElseThrow(ForbiddenException::new);

        // Get meal counts for requested days
        List<MealPlanRepository.DailyMealCount> dbCounts = mealPlanRepository.countMealsByWorkspaceIdAndDateIn(workspaceId, request.getDates());
        Map<LocalDate, Long> existingMealsPerDay = dbCounts.stream()
                .collect(Collectors.toMap(
                        MealPlanRepository.DailyMealCount::getDate,
                        MealPlanRepository.DailyMealCount::getCount
                ));

        // Limit validation - add 1 meal for each date in request
        for (LocalDate date : request.getDates()) {
            long dbCount = existingMealsPerDay.getOrDefault(date, 0L);
            if (1L + dbCount > 10) {
                throw new BadRequestException();
            }
        }

        Recipe recipe = null;
        if (request.getRecipeId() != null) {
            recipe = recipeRepository.findById(request.getRecipeId()).orElseThrow(NotFoundException::new);
        } else if (request.getCustomName() == null || request.getCustomName().isBlank()) {
            throw new BadRequestException(); // Custom name is mandatory if recipe is absent
        }

        List<MealPlan> plansToSave = new ArrayList<>();
        // Multi-Date picker dates (batch cooking)
        for (LocalDate date : request.getDates()) {
            MealPlan plan = new MealPlan(workspace, date);
            if (recipe != null) {
                plan.setRecipe(recipe);
            } else {
                plan.setCustomName(request.getCustomName());
            }
            plansToSave.add(plan);
        }

        return mealPlanRepository.saveAll(plansToSave);
    }

    @Transactional
    public Recipe cloneRecipeToMyCookbook(UUID workspaceId, UUID recipeId, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        // Can only clone if recipe is used in shared meal plan
        if (!mealPlanRepository.existsByWorkspaceIdAndRecipeId(workspaceId, recipeId)) {
            throw new ForbiddenException();
        }

        Recipe original = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        User me = userRepository.findById(currentUserId).orElseThrow(NotFoundException::new);

        Recipe cloned = new Recipe(original.getName(), me);
        for (RecipeIngredient origIngredient : original.getIngredients()) {
            cloned.addIngredient(new RecipeIngredient(origIngredient.getName(), origIngredient.getAmount()));
        }

        return recipeRepository.save(cloned);
    }

    @Transactional
    public void importRecipeToShopList(UUID workspaceId, UUID recipeId, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        boolean isAuthor = recipe.getAuthor().getId().equals(currentUserId);
        boolean isUsedInWorkspace = mealPlanRepository.existsByWorkspaceIdAndRecipeId(workspaceId, recipeId);

        // User can import only his own recipes or foreign recipes in his meal plan
        if (!isAuthor && !isUsedInWorkspace) {
            throw new ForbiddenException();
        }

        // Amount must be in description to prevent char limit errors in DB
        List<ShopItemRequest> requests = recipe.getIngredients().stream().map(ing -> new ShopItemRequest(ing.getName(), ing.getAmount(), false, null)).toList();

        shopItemService.createItemsBulk(workspaceId, requests, currentUserId);
    }
}