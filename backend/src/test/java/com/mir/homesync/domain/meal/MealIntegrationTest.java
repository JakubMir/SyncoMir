package com.mir.homesync.domain.meal;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.meal.dto.MealPlanRequest;
import com.mir.homesync.domain.meal.dto.RecipeRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import java.time.LocalDate;
import java.util.List;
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

    private void createMealPlanHelper(String recipeId, String customName, List<LocalDate> dates) {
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
                List.of(LocalDate.now(), LocalDate.now().plusDays(1), LocalDate.now().plusDays(2)),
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
    void shouldFailIfMealHasNoRecipeAndNoCustomName() {
        MealPlanRequest request = new MealPlanRequest(
                List.of(LocalDate.now()),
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
    void shouldGetWorkspaceMealPlansInRange() {
        createMealPlanHelper(null, "Monday lunch", List.of(LocalDate.now()));
        createMealPlanHelper(null, "Friday dinner", List.of(LocalDate.now().plusDays(4)));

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

        createMealPlanHelper(recipeId, null, List.of(LocalDate.now()));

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
        createMealPlanHelper(recipeId, null, List.of(LocalDate.now()));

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
}