package com.mir.homesync.domain.meal.dto;

import com.mir.homesync.domain.meal.RecipeIngredient;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecipeRequest {
    @NotBlank
    @Size(min = 1, max = 50)
    private String name;

    @Size(max = 50)
    private List<RecipeIngredientDto> ingredients = new ArrayList<>();

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class RecipeIngredientDto {
        @NotBlank
        @Size(min = 1, max = 50)
        private String name;

        @Size(max = 50)
        private String amount;
    }
}
