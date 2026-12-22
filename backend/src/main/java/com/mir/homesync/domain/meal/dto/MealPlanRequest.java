package com.mir.homesync.domain.meal.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.validator.constraints.Length;
import java.time.LocalDate;
import java.util.Set;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MealPlanRequest {
    @NotEmpty
    @Size(max = 30) // Max 1 month in one request
    private Set<@NotNull LocalDate> dates; // Support multiple days selection

    private UUID recipeId;

    @Length(max = 100)
    private String customName;
}