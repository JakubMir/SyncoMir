package com.mir.homesync.domain.meal.dto;

import com.mir.homesync.domain.meal.MealPlan;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MealPlanResponse implements ResponseDto {
    @NotNull
    private UUID id;

    @NotNull
    private LocalDate date;

    private RecipeDto recipe;

    private String customName;

    private Instant createdAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecipeDto {
        private UUID id;
        private String name;
    }

    public MealPlanResponse(MealPlan mealPlan) {
        this.id = mealPlan.getId();
        this.date = mealPlan.getDate();

        if (mealPlan.getRecipe() != null) {
            this.recipe = new RecipeDto(
                    mealPlan.getRecipe().getId(),
                    mealPlan.getRecipe().getName()
            );
        }

        this.customName = mealPlan.getCustomName();
        this.createdAt = mealPlan.getCreatedAt();
    }
}