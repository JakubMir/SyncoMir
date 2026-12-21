package com.mir.homesync.domain.meal;

import com.mir.homesync.domain.user.User;
import jakarta.persistence.*;
import lombok.AccessLevel;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.validator.constraints.Length;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "recipes")
@Getter
@Setter
@NoArgsConstructor(access = AccessLevel.PROTECTED)
public class Recipe {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(nullable = false)
    @Length(min = 1, max = 100)
    private String name;

    @OneToMany(mappedBy = "recipe", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<RecipeIngredient> ingredients = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    @CreationTimestamp
    private Instant createdAt;

    public Recipe(String name, User author) {
        this.name = name;
        this.author = author;
    }

    public void addIngredient(RecipeIngredient ingredient) {
        ingredients.add(ingredient);
        ingredient.setRecipe(this);
    }

    // Clears existing ingredients (triggering orphan removal) and attaches the replacement set
    public void replaceIngredients(List<RecipeIngredient> newIngredients) {
        this.ingredients.clear();
        for (RecipeIngredient ingredient : newIngredients) {
            addIngredient(ingredient);
        }
    }

    public Recipe cloneFor(User newAuthor) {
        Recipe cloned = new Recipe(this.name, newAuthor);
        for (RecipeIngredient origIngredient : this.ingredients) {
            cloned.addIngredient(new RecipeIngredient(origIngredient.getName(), origIngredient.getAmount()));
        }
        return cloned;
    }

    public boolean isAuthoredBy(UUID userId) {
        return userId != null && this.author != null && userId.equals(this.author.getId());
    }
}