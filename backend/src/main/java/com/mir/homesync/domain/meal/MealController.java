package com.mir.homesync.domain.meal;

import com.mir.homesync.domain.meal.dto.*;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.utils.response.ArrayResponse;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("meals")
public class MealController {

    private final RecipeService recipeService;
    private final MealPlanService mealPlanService;

    public MealController(RecipeService recipeService, MealPlanService mealPlanService) {
        this.recipeService = recipeService;
        this.mealPlanService = mealPlanService;
    }

    @PostMapping(value = "/recipes", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectResponse<RecipeResponse> createRecipe(
            @RequestBody @Valid RecipeRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ObjectResponse.of(recipeService.createRecipe(request, currentUser.getId()));
    }

    @GetMapping("/recipes")
    public ArrayResponse<RecipeResponse> getMyRecipes(@AuthenticationPrincipal User currentUser) {
        return ArrayResponse.of(recipeService.getUserRecipes(currentUser.getId()), RecipeResponse::new);
    }

    @GetMapping(value = "/recipes/{recipeId}", produces = "application/json")
    public ObjectResponse<RecipeResponse> getRecipe(
            @PathVariable UUID recipeId,
            @AuthenticationPrincipal User currentUser) {
        return ObjectResponse.of(recipeService.getRecipeById(recipeId, currentUser.getId()));
    }

    @PutMapping(value = "/recipes/{recipeId}", produces = "application/json")
    public ObjectResponse<RecipeResponse> updateRecipe(
            @PathVariable UUID recipeId,
            @RequestBody @Valid RecipeRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ObjectResponse.of(recipeService.updateRecipe(recipeId, request, currentUser.getId()));
    }

    @DeleteMapping("/recipes/{recipeId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteRecipe(@PathVariable UUID recipeId, @AuthenticationPrincipal User currentUser) {
        recipeService.deleteRecipe(recipeId, currentUser.getId());
    }

    @PostMapping(value = "/workspaces/{workspaceId}", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    public ArrayResponse<MealPlanResponse> createMealPlans(
            @PathVariable UUID workspaceId,
            @RequestBody @Valid MealPlanRequest request,
            @AuthenticationPrincipal User currentUser) {
        List<MealPlan> created = mealPlanService.createMealPlans(workspaceId, request, currentUser.getId());
        return ArrayResponse.of(created, MealPlanResponse::new);
    }

    @GetMapping(value = "/workspaces/{workspaceId}", produces = "application/json")
    public ArrayResponse<MealPlanResponse> getMealPlans(
            @PathVariable UUID workspaceId,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate from,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate to,
            @AuthenticationPrincipal User currentUser) {
        List<MealPlan> meals = mealPlanService.getWorkspaceMealPlans(workspaceId, from, to, currentUser.getId());
        return ArrayResponse.of(meals, MealPlanResponse::new);
    }

    @PutMapping(value = "/workspaces/{workspaceId}/plans/{mealPlanId}", consumes = "application/json", produces = "application/json")
    public ObjectResponse<MealPlanResponse> updateMealPlan(
            @PathVariable UUID workspaceId,
            @PathVariable UUID mealPlanId,
            @RequestBody @Valid MealPlanRequest request,
            @AuthenticationPrincipal User currentUser) {
        MealPlan updated = mealPlanService.updateMealPlan(workspaceId, mealPlanId, request, currentUser.getId());
        return ObjectResponse.of(updated, MealPlanResponse::new);
    }

    @PatchMapping(value = "/workspaces/{workspaceId}/plans/{mealPlanId}", consumes = "application/json", produces = "application/json")
    public ObjectResponse<MealPlanResponse> updateMealPlanDate(
            @PathVariable UUID workspaceId,
            @PathVariable UUID mealPlanId,
            @RequestBody @Valid MealPlanUpdateDateRequest request,
            @AuthenticationPrincipal User currentUser) {
        MealPlan updated = mealPlanService.updateMealPlanDate(workspaceId, mealPlanId, request.getDate(), currentUser.getId());
        return ObjectResponse.of(updated, MealPlanResponse::new);
    }

    @DeleteMapping(value = "/workspaces/{workspaceId}/plans/{mealPlanId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMealPlan(
            @PathVariable UUID workspaceId,
            @PathVariable UUID mealPlanId,
            @AuthenticationPrincipal User currentUser) {
        mealPlanService.deleteMealPlan(workspaceId, mealPlanId, currentUser.getId());
    }

    @PostMapping("/workspaces/{workspaceId}/import-recipe/{recipeId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void importRecipeToShopList(
            @PathVariable UUID workspaceId,
            @PathVariable UUID recipeId,
            @AuthenticationPrincipal User currentUser) {
        mealPlanService.importRecipeToShopList(workspaceId, recipeId, currentUser.getId());
    }

    @PostMapping("/workspaces/{workspaceId}/clone-recipe/{recipeId}")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectResponse<RecipeResponse> cloneRecipeToMyCookbook(
            @PathVariable UUID workspaceId,
            @PathVariable UUID recipeId,
            @AuthenticationPrincipal User currentUser) {
        Recipe cloned = recipeService.cloneRecipeToMyCookbook(workspaceId, recipeId, currentUser.getId());
        return ObjectResponse.of(cloned, RecipeResponse::new);
    }
}
