package com.mir.homesync.domain.meal.dto;

import com.mir.homesync.domain.meal.Recipe;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class RecipeResponse implements ResponseDto {
    @NotNull
    private UUID id;

    @NotNull
    private AuthorDto author;

    @NotBlank
    private String name;

    private List<IngredientDto> ingredients = new ArrayList<>();

    private Instant createdAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AuthorDto {
        private UUID id;
        private String name;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IngredientDto {
        private UUID id;
        private String name;
        private String amount;
    }

    public RecipeResponse(Recipe recipe) {
        this.id = recipe.getId();
        this.author = new AuthorDto(recipe.getAuthor().getId(), recipe.getAuthor().getName());
        this.name = recipe.getName();
        this.createdAt = recipe.getCreatedAt();

        if (recipe.getIngredients() != null) {
            this.ingredients = recipe.getIngredients().stream()
                    .map(ing -> new IngredientDto(ing.getId(), ing.getName(), ing.getAmount()))
                    .toList();
        }
    }
}
