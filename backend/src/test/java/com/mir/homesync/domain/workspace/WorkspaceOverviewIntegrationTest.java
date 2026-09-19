package com.mir.homesync.domain.workspace;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.meal.dto.MealPlanRequest;
import com.mir.homesync.domain.shopitem.dto.ShopItemRequest;
import com.mir.homesync.domain.task.dto.TaskRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import java.time.LocalDate;
import java.util.Set;

import static com.mir.homesync.utils.TestConstants.*;
import static org.hamcrest.Matchers.*;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class WorkspaceOverviewIntegrationTest extends BaseIntegrationTest {

    @Test
    void shouldGetWorkspaceOverviewSuccessfully() {
        LocalDate today = LocalDate.now();

        TaskRequest taskReq = new TaskRequest("Overview Task", "Task Description", today, null, false);
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(taskReq)
                .when()
                .post("/tasks/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201);

        ShopItemRequest shopReq = new ShopItemRequest("Overview Milk", "1L", false, null);
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(shopReq)
                .when()
                .post("/shop-items/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201);

        MealPlanRequest mealReq = new MealPlanRequest(Set.of(today), null, "Lunch Pasta");
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(mealReq)
                .when()
                .post("/meals/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(201);

        givenAuth(SEED_USER2_EMAIL)
                .queryParam("clientDate", today.toString())
                .when()
                .get("/workspaces/" + SEED_WS1_ID + "/overview")
                .then()
                .statusCode(200)
                .body("data.tasks", hasSize(1))
                .body("data.tasks[0].title", is("Overview Task"))
                .body("data.shopItems", hasSize(1))
                .body("data.shopItems[0].title", is("Overview Milk"))
                .body("data.todayMeals", hasSize(1))
                .body("data.todayMeals[0].customName", is("Lunch Pasta"))
                .body("data.tomorrowMeals", hasSize(0));
    }

    @Test
    void shouldReturn403WhenNonMemberRequestsOverview() {
        LocalDate today = LocalDate.now();
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .queryParam("clientDate", today.toString())
                .when()
                .get("/workspaces/" + SEED_WS1_ID + "/overview")
                .then()
                .statusCode(403);
    }

    @Test
    void shouldReturn400WhenClientDateIsMissing() {
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/" + SEED_WS1_ID + "/overview")
                .then()
                .statusCode(400);
    }
}