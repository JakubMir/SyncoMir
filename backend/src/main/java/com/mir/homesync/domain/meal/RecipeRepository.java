package com.mir.homesync.domain.meal;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface RecipeRepository extends JpaRepository<Recipe, UUID> {
    // Eager load and prevent N+1 problem
    @EntityGraph(attributePaths = {"ingredients", "author"})
    List<Recipe> findAllByAuthorIdOrderByNameAsc(UUID authorId);
}