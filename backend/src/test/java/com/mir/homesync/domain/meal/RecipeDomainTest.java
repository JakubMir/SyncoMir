package com.mir.homesync.domain.meal;

import com.mir.homesync.domain.user.User;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class RecipeDomainTest {

    @Test
    void replaceIngredients_clearsOldAndAttachesNewWithBackReference() {
        User author = new User("chef@mail.com", "hash", "Chef");
        Recipe recipe = new Recipe("Pasta", author);
        recipe.addIngredient(new RecipeIngredient("Old", "100g"));

        recipe.replaceIngredients(List.of(
                new RecipeIngredient("Tomato", "2 pcs"),
                new RecipeIngredient("Basil", "1 bunch")
        ));

        assertThat(recipe.getIngredients()).hasSize(2);
        assertThat(recipe.getIngredients())
                .extracting(RecipeIngredient::getName)
                .containsExactly("Tomato", "Basil");
        assertThat(recipe.getIngredients())
                .allSatisfy(ing -> assertThat(ing.getRecipe()).isSameAs(recipe));
    }

    @Test
    void cloneFor_createsIndependentCopyOwnedByTargetUser() {
        User originalAuthor = new User("author@mail.com", "hash", "Author");
        User cloner = new User("cloner@mail.com", "hash", "Cloner");

        Recipe original = new Recipe("Goulash", originalAuthor);
        original.addIngredient(new RecipeIngredient("Beef", "500g"));
        original.addIngredient(new RecipeIngredient("Onion", "2 pcs"));

        Recipe cloned = original.cloneFor(cloner);

        assertThat(cloned).isNotSameAs(original);
        assertThat(cloned.getAuthor()).isSameAs(cloner);
        assertThat(cloned.getName()).isEqualTo("Goulash");
        assertThat(cloned.getIngredients()).hasSize(2);
        assertThat(cloned.getIngredients())
                .allSatisfy(ing -> assertThat(ing.getRecipe()).isSameAs(cloned));
        assertThat(cloned.getIngredients().getFirst()).isNotSameAs(original.getIngredients().getFirst());
    }
}
