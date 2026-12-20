package com.mir.homesync.domain.meal.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecipeRequest {
    @NotBlank
    @Size(min = 1, max = 50)
    private String name;

    @NotNull
    @Size(max = 50)
    private List<@Valid RecipeIngredientDto> ingredients = new ArrayList<>();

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
