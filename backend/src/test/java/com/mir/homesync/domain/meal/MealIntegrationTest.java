package com.mir.homesync.domain.meal;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.meal.dto.MealPlanRequest;
import com.mir.homesync.domain.meal.dto.RecipeRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import java.time.LocalDate;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static com.mir.homesync.utils.TestConstants.*;
import static org.hamcrest.Matchers.*;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class MealIntegrationTest extends BaseIntegrationTest {
    private String createRecipeHelper(String name) {
        RecipeRequest.RecipeIngredientDto ing1 = new RecipeRequest.RecipeIngredientDto("Milk", "2 litres");
        RecipeRequest recipeReq = new RecipeRequest(name, List.of(ing1));

        return givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(recipeReq)
                .when()
                .post("/meals/recipes")
                .then()
                .statusCode(201)
                .extract().path("data.id");
    }

    private void createMealPlanHelper(String recipeId, String customName, Set<LocalDate> dates) {
        MealPlanRequest request = new MealPlanRequest(dates, recipeId != null ? UUID.fromString(recipeId) : null, customName);
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(201);
    }

    @Test
    void shouldCreateAndUpdateOwnRecipe() {
        RecipeRequest.RecipeIngredientDto ing = new RecipeRequest.RecipeIngredientDto("Flour", "500g");
        RecipeRequest createReq = new RecipeRequest("Pancake Mix", List.of(ing));

        String recipeId = givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(createReq)
                .when()
                .post("/meals/recipes")
                .then()
                .statusCode(201)
                .body("data.name", is("Pancake Mix"))
                .extract().path("data.id");

        RecipeRequest.RecipeIngredientDto newIng = new RecipeRequest.RecipeIngredientDto("Sugar", "100g");
        RecipeRequest updateReq = new RecipeRequest("Sweet Pancake Mix", List.of(newIng));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(updateReq)
                .when()
                .put("/meals/recipes/" + recipeId)
                .then()
                .statusCode(200)
                .body("data.name", is("Sweet Pancake Mix"))
                .body("data.ingredients", hasSize(1))
                .body("data.ingredients[0].name", is("Sugar"));
    }

    @Test
    void shouldUpdateMealPlanCustomNameWhenRecipeIsUpdated() {
        String recipeId = createRecipeHelper("Old Recipe Name");

        createMealPlanHelper(recipeId, null, Set.of(LocalDate.now()));

        RecipeRequest updateReq = new RecipeRequest("Updated Recipe Name", List.of());
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(updateReq)
                .when()
                .put("/meals/recipes/" + recipeId)
                .then()
                .statusCode(200);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/meals/recipes/" + recipeId)
                .then()
                .statusCode(204);

        givenAuth(SEED_USER1_EMAIL)
                .queryParam("from", LocalDate.now().toString())
                .queryParam("to", LocalDate.now().toString())
                .when()
                .get("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].recipe", nullValue())
                .body("data[0].customName", is("Updated Recipe Name"));
    }

    @Test
    void shouldImportRecipeIngredientsToShopListAsBulk() {
        RecipeRequest.RecipeIngredientDto ing1 = new RecipeRequest.RecipeIngredientDto("Milk", "2 litres");
        RecipeRequest.RecipeIngredientDto ing2 = new RecipeRequest.RecipeIngredientDto("Eggs", "10x");
        RecipeRequest recipeReq = new RecipeRequest("Pancakes", List.of(ing1, ing2));

        String recipeId = givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(recipeReq)
                .when()
                .post("/meals/recipes")
                .then()
                .statusCode(201)
                .extract().path("data.id");

        // Import recipe to shopping list
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID + "/import-recipe/" + recipeId)
                .then()
                .statusCode(204);

        // Verify that items are imported to shopping list with appropriate sorting
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/shop-items/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data", hasSize(2))
                .body("data.title", hasItems("Milk", "Eggs"))
                .body("data.description", hasItems("2 litres", "10x"))
                .body("data.isBought", everyItem(is(false)))
                .body("data[0].position", greaterThan(0.0f))
                .body("data[1].position", greaterThan(0.0f));
    }

    @Test
    void shouldCreateBatchMealPlansWithoutRecipe() {
        MealPlanRequest request = new MealPlanRequest(
                Set.of(LocalDate.now(), LocalDate.now().plusDays(1), LocalDate.now().plusDays(2)),
                null,
                "Batch Goulash"
        );

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(201)
                .body("data", hasSize(3))
                .body("data.customName", everyItem(is("Batch Goulash")));
    }

    @Test
    void shouldReturn403WhenUpdatingForeignRecipe() {
        String recipeId = createRecipeHelper("User 1 Secret Recipe");

        RecipeRequest updateReq = new RecipeRequest("Hacked Name", List.of());
        givenAuth(SEED_USER2_EMAIL)
                .contentType(ContentType.JSON)
                .body(updateReq)
                .when()
                .put("/meals/recipes/" + recipeId)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldDeleteRecipeAndSetMealPlanRecipeToNull() {
        String recipeId = createRecipeHelper("Recipe to Delete");
        createMealPlanHelper(recipeId, "Custom Name", Set.of(LocalDate.now()));

        // Delete Recipe
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/meals/recipes/" + recipeId)
                .then()
                .statusCode(204);

        // Verify that meal plan still exists in workspace, but recipe is null
        givenAuth(SEED_USER1_EMAIL)
                .queryParam("from", LocalDate.now().toString())
                .queryParam("to", LocalDate.now().toString())
                .when()
                .get("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].recipe", nullValue())
                .body("data[0].customName", is("Recipe to Delete"));
    }

    @Test
    void shouldReturn400WhenAddingBatchMealForMoreThan30Days() {
        Set<LocalDate> dates = new HashSet<>();

        for(int i = 0; i < 31; i++) {
            dates.add(LocalDate.now().plusDays(i));
        }
        MealPlanRequest request = new MealPlanRequest(
                dates,
                null,
                "Batch for more than 30 days"
        );

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn400WhenExceeding10MealsPerDay() {
        LocalDate targetDate = LocalDate.now();

        for (int i = 0; i < 10; i++) {
            MealPlanRequest request = new MealPlanRequest(
                    Set.of(targetDate),
                    null,
                    "Meal " + i
            );

            givenAuth(SEED_USER1_EMAIL)
                    .contentType(ContentType.JSON)
                    .body(request)
                    .when()
                    .post("/meals/workspaces/" + SEED_WS1_ID)
                    .then()
                    .statusCode(201);
        }

        // Try to exceed limit for the same day
        MealPlanRequest failingRequest = new MealPlanRequest(
                Set.of(targetDate),
                null,
                "Over limit food"
        );

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(failingRequest)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(400);
    }

    @Test
    void shouldFailIfMealHasNoRecipeAndNoCustomName() {
        MealPlanRequest request = new MealPlanRequest(
                Set.of(LocalDate.now()),
                null,
                ""
        );

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(400);
    }

    @Test
    void shouldUpdateAndDeleteMealPlan() {
        // Create meal plan
        MealPlanRequest createReq = new MealPlanRequest(Set.of(LocalDate.now()), null, "Original Meal");
        String mealPlanId = givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(createReq)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(201)
                .extract().path("data[0].id");

        // Update meal plan details
        MealPlanRequest updateReq = new MealPlanRequest(Set.of(LocalDate.now().plusDays(1)), null, "Updated Meal");
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(updateReq)
                .when()
                .put("/meals/workspaces/" + SEED_WS1_ID + "/plans/" + mealPlanId)
                .then()
                .statusCode(200)
                .body("data.customName", is("Updated Meal"))
                .body("data.date", is(LocalDate.now().plusDays(1).toString()));

        // Delete meal plan
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/meals/workspaces/" + SEED_WS1_ID + "/plans/" + mealPlanId)
                .then()
                .statusCode(204);
    }

    @Test
    void shouldReturn403WhenImportingForeignRecipeNotUsedInWorkspace() {
        String foreignRecipeId = createRecipeHelper("User 1 Private Recipe");

        // User 2 tries to import User 1's recipe into workspace, but it's not planned in meals
        givenAuth(SEED_USER2_EMAIL)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID + "/import-recipe/" + foreignRecipeId)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldGetWorkspaceMealPlansInRange() {
        createMealPlanHelper(null, "Monday lunch", Set.of(LocalDate.now()));
        createMealPlanHelper(null, "Friday dinner", Set.of(LocalDate.now().plusDays(4)));

        givenAuth(SEED_USER2_EMAIL) // Test that member can see it too
                .queryParam("from", LocalDate.now().minusDays(1).toString())
                .queryParam("to", LocalDate.now().plusDays(5).toString())
                .when()
                .get("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data", hasSize(2))
                .body("data.customName", hasItems("Monday lunch", "Friday dinner"));
    }

    @Test
    void shouldReturn403WhenAccessingForeignWorkspaceMeals() {
        // SEED_NON_MEMBER_EMAIL doesn't belong to SEED_WS1_ID
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .queryParam("from", LocalDate.now().toString())
                .queryParam("to", LocalDate.now().toString())
                .when()
                .get("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldCloneForeignRecipeUsedInSharedWorkspace() {
        String recipeId = createRecipeHelper("Secret recipe");

        createMealPlanHelper(recipeId, null, Set.of(LocalDate.now()));

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID + "/clone-recipe/" + recipeId)
                .then()
                .statusCode(201)
                .body("data.name", is("Secret recipe"))
                .body("data.author.id", is(SEED_USER2_ID));
    }

    @Test
    void shouldReturn403WhenCloningForeignRecipeNotUsedInWorkspace() {
        String recipeId = createRecipeHelper("Secret foreign recipe");

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID + "/clone-recipe/" + recipeId)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldGetOwnRecipeById() {
        String recipeId = createRecipeHelper("My special soup");

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/meals/recipes/" + recipeId)
                .then()
                .statusCode(200)
                .body("data.name", is("My special soup"))
                .body("data.ingredients", hasSize(1))
                .body("data.ingredients[0].name", is("Milk"));
    }

    @Test
    void shouldGetForeignRecipeIfUsedInWorkspace() {
        String recipeId = createRecipeHelper("Shared goulash");
        createMealPlanHelper(recipeId, null, Set.of(LocalDate.now()));

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/meals/recipes/" + recipeId)
                .then()
                .statusCode(200)
                .body("data.name", is("Shared goulash"))
                .body("data.author.id", is(SEED_USER1_ID));
    }

    @Test
    void shouldReturn403WhenGettingForeignRecipeNotUsedInWorkspace() {
        String recipeId = createRecipeHelper("Secret family recipe");

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/meals/recipes/" + recipeId)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldReturn403WhenAttachingForeignPrivateRecipeToMealPlan() {
        String privateRecipeId = createRecipeHelper("Private Soup");

        MealPlanRequest request = new MealPlanRequest(
                Set.of(LocalDate.now()),
                UUID.fromString(privateRecipeId),
                null
        );

        givenAuth(SEED_USER2_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldReturn400WithFieldErrorsWhenRecipeIngredientNameIsBlank() {
        RecipeRequest.RecipeIngredientDto blankIng = new RecipeRequest.RecipeIngredientDto("", "100g");
        RecipeRequest invalidReq = new RecipeRequest("Valid Recipe", List.of(blankIng));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(invalidReq)
                .when()
                .post("/meals/recipes")
                .then()
                .statusCode(400)
                .body("status", is(400))
                .body("fieldErrors", notNullValue());
    }
}