package com.mir.homesync.domain.meal;

import com.mir.homesync.domain.meal.dto.RecipeRequest;
import com.mir.homesync.domain.meal.dto.RecipeResponse;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.WorkspaceAccessGuard;
import com.mir.homesync.events.meal.RecipeDeletedEvent;
import com.mir.homesync.events.meal.RecipeUpdatedMultiWorkspaceEvent;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class RecipeService {

    private final RecipeRepository recipeRepository;
    private final MealPlanRepository mealPlanRepository;
    private final WorkspaceAccessGuard accessGuard;
    private final UserRepository userRepository;
    private final ApplicationEventPublisher eventPublisher;

    public RecipeService(
            RecipeRepository recipeRepository,
            MealPlanRepository mealPlanRepository,
            WorkspaceAccessGuard accessGuard,
            UserRepository userRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.recipeRepository = recipeRepository;
        this.mealPlanRepository = mealPlanRepository;
        this.accessGuard = accessGuard;
        this.userRepository = userRepository;
        this.eventPublisher = eventPublisher;
    }

    // Allow referencing only recipes authored by caller or already shared in the target workspace (prevents IDOR)
    @Transactional(readOnly = true)
    public Recipe resolveAccessibleRecipe(UUID workspaceId, UUID recipeId, UUID currentUserId) {
        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        boolean isAuthor = recipe.isAuthoredBy(currentUserId);
        boolean isSharedInWorkspace = mealPlanRepository.existsByWorkspaceIdAndRecipeId(workspaceId, recipeId);

        if (!isAuthor && !isSharedInWorkspace) {
            throw new ForbiddenException();
        }
        return recipe;
    }

    @Transactional
    public RecipeResponse createRecipe(RecipeRequest request, UUID currentUserId) {
        User author = userRepository.findById(currentUserId).orElseThrow(NotFoundException::new);
        Recipe recipe = new Recipe(request.getName(), author);

        List<RecipeIngredient> ingredients = request.getIngredients().stream()
                .map(dto -> new RecipeIngredient(dto.getName(), dto.getAmount()))
                .toList();
        recipe.replaceIngredients(ingredients);

        Recipe saved = recipeRepository.save(recipe);
        return new RecipeResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<Recipe> getUserRecipes(UUID currentUserId) {
        return recipeRepository.findAllByAuthorIdOrderByNameAsc(currentUserId);
    }

    @Transactional(readOnly = true)
    public RecipeResponse getRecipeById(UUID recipeId, UUID currentUserId) {
        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);

        boolean isAuthor = recipe.isAuthoredBy(currentUserId);
        boolean isSharedWithMe = mealPlanRepository.isRecipeUsedInUserWorkspaces(recipeId, currentUserId);

        if (!isAuthor && !isSharedWithMe) {
            throw new ForbiddenException(); // Prevent accessing foreign private recipes
        }

        return new RecipeResponse(recipe);
    }

    @Transactional
    public RecipeResponse updateRecipe(UUID recipeId, RecipeRequest request, UUID currentUserId) {
        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        if (!recipe.isAuthoredBy(currentUserId)) {
            throw new ForbiddenException();
        }

        recipe.setName(request.getName());
        List<RecipeIngredient> updatedIngredients = request.getIngredients().stream()
                .map(dto -> new RecipeIngredient(dto.getName(), dto.getAmount()))
                .toList();
        recipe.replaceIngredients(updatedIngredients);

        Recipe updated = recipeRepository.saveAndFlush(recipe);

        // Sync meal fallback customName (for recipe deletion case)
        mealPlanRepository.updateCustomNameByRecipeId(recipeId, request.getName());

        List<UUID> affectedWorkspaceIds = mealPlanRepository.findWorkspaceIdsByRecipeId(recipeId);
        if (!affectedWorkspaceIds.isEmpty()) {
            eventPublisher.publishEvent(new RecipeUpdatedMultiWorkspaceEvent(this, affectedWorkspaceIds, recipeId));
        }

        return new RecipeResponse(updated);
    }

    @Transactional
    public void deleteRecipe(UUID recipeId, UUID currentUserId) {
        Recipe recipe = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        if (!recipe.isAuthoredBy(currentUserId)) {
            throw new ForbiddenException();
        }

        List<UUID> affectedWorkspaceIds = mealPlanRepository.findWorkspaceIdsByRecipeId(recipeId);

        // Delete and flush - DB triggers ON DELETE SET NULL on referencing meal plans
        recipeRepository.delete(recipe);
        recipeRepository.flush();

        if (!affectedWorkspaceIds.isEmpty()) {
            eventPublisher.publishEvent(new RecipeDeletedEvent(this, affectedWorkspaceIds, recipeId));
        }
    }

    @Transactional
    public Recipe cloneRecipeToMyCookbook(UUID workspaceId, UUID recipeId, UUID currentUserId) {
        accessGuard.requireMember(workspaceId, currentUserId);

        // Can only clone if recipe is used in a shared workspace meal plan
        if (!mealPlanRepository.existsByWorkspaceIdAndRecipeId(workspaceId, recipeId)) {
            throw new ForbiddenException();
        }

        Recipe original = recipeRepository.findById(recipeId).orElseThrow(NotFoundException::new);
        User me = userRepository.findById(currentUserId).orElseThrow(NotFoundException::new);

        return recipeRepository.save(original.cloneFor(me));
    }
}
