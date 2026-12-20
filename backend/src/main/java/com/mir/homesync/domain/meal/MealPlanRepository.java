package com.mir.homesync.domain.meal;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface MealPlanRepository extends JpaRepository<MealPlan, UUID> {
    Optional<MealPlan> findByIdAndWorkspaceId(UUID id, UUID workspaceId);
    // Prevent N+1 problem
    @Query("SELECT m FROM MealPlan m LEFT JOIN FETCH m.recipe WHERE m.workspace.id = :workspaceId AND m.date >= :startDate AND m.date <= :endDate ORDER BY m.date ASC, m.createdAt ASC")
    List<MealPlan> findByWorkspaceAndDateRange(UUID workspaceId, LocalDate startDate, LocalDate endDate);

    boolean existsByWorkspaceIdAndRecipeId(UUID workspaceId, UUID recipeId);

    @Query("SELECT COUNT(m) > 0 FROM MealPlan m JOIN m.workspace.members mem WHERE m.recipe.id = :recipeId AND mem.id = :userId")
    boolean isRecipeUsedInUserWorkspaces(UUID recipeId, UUID userId);

    // Count meals for specific days (limit protection - max x per day)
    @Query("SELECT m.date AS date, COUNT(m) AS count FROM MealPlan m WHERE m.workspace.id = :workspaceId AND m.date IN :dates GROUP BY m.date")
    List<DailyMealCount> countMealsByWorkspaceIdAndDateIn(UUID workspaceId, Set<LocalDate> dates);

    @Query("SELECT DISTINCT m.workspace.id FROM MealPlan m WHERE m.recipe.id = :recipeId")
    List<UUID> findWorkspaceIdsByRecipeId(UUID recipeId);

    // Update custom name of meal (fallback for recipe deletion)
    @Modifying
    @Query("UPDATE MealPlan m SET m.customName = :newName WHERE m.recipe.id = :recipeId")
    void updateCustomNameByRecipeId(UUID recipeId, String newName);

    // Spring Data JPA Projection (no need for DTO)
    interface DailyMealCount {
        LocalDate getDate();
        Long getCount();
    }
}
