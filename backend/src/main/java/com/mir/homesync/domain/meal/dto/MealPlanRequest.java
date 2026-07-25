package com.mir.homesync.domain.meal.dto;

import jakarta.validation.constraints.NotEmpty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.validator.constraints.Length;
import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MealPlanRequest {
    @NotEmpty
    private List<LocalDate> dates; // Support multiple days selection

    private UUID recipeId;

    @Length(max = 100)
    private String customName;
}