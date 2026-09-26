package com.mir.homesync.domain.task;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.task.dto.TaskBulkDeleteRequest;
import com.mir.homesync.domain.task.dto.TaskRequest;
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
public class TaskIntegrationTest extends BaseIntegrationTest {

    private String createTaskHelper(String title) {
        TaskRequest request = new TaskRequest(title, "Test Description", null, null, false);
        return givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/tasks/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201)
                .extract()
                .path("data.id");
    }

    @Test
    void shouldCreateNewTask() {
        TaskRequest request = new TaskRequest("Buy milk", "2 liters", LocalDate.now().plusDays(2), SEED_USER1_UUID, false);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/tasks/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201)
                .body("data.id", notNullValue())
                .body("data.title", is("Buy milk"))
                .body("data.completed", is(false))
                .body("data.dueDate", notNullValue())
                .body("data.assignee.id", is(SEED_USER1_UUID.toString()))
                .body("data.assignee.name", is("User1"));
    }

    @Test
    void shouldReturn403WhenCreatingTaskInForeignWorkspace() {
        TaskRequest request = new TaskRequest("Hacker Task", null, null, null, false);

        // newuser@mail.com not in WS1
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/tasks/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(403);
    }

    @Test
    void shouldReturn400WhenAssigningNonMember() {
        // Try to assign task to non-member user
        TaskRequest request = new TaskRequest("Buy milk", null, null, SEED_NON_MEMBER_UUID, false);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/tasks/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldGetWorkspaceTasksSorted() {
        createTaskHelper("Task A");
        createTaskHelper("Task B");

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/tasks/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data", hasSize(greaterThanOrEqualTo(2)))
                .body("data[0].title", notNullValue())
                .body("data[0].completed", is(false));
    }

    @Test
    void shouldReturn403WhenGettingTasksFromForeignWorkspace() {
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .when()
                .get("/tasks/" + SEED_WS1_ID)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldToggleTaskCompletion() {
        String taskId = createTaskHelper("Toggle Me");

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .patch("/tasks/" + SEED_WS1_ID + "/" + taskId + "/toggle")
                .then()
                .statusCode(200)
                .body("data.completed", is(true));

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .patch("/tasks/" + SEED_WS1_ID + "/" + taskId + "/toggle")
                .then()
                .statusCode(200)
                .body("data.completed", is(false));
    }

    @Test
    void shouldUpdateTaskFully() {
        String taskId = createTaskHelper("Old Title");

        TaskRequest updateReq = new TaskRequest("New Title", "Updated Description", LocalDate.now(), null, true);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(updateReq)
                .when()
                .patch("/tasks/" + SEED_WS1_ID + "/" + taskId)
                .then()
                .statusCode(200)
                .body("data.title", is("New Title"))
                .body("data.description", is("Updated Description"))
                .body("data.completed", is(true));
    }

    @Test
    void shouldReturn404WhenTogglingTaskFromDifferentWorkspace() {
        String fakeTaskId = UUID.randomUUID().toString();

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .patch("/tasks/" + SEED_WS1_ID + "/" + fakeTaskId + "/toggle")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldDeleteTask() {
        String taskId = createTaskHelper("Delete Me");

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/tasks/" + SEED_WS1_ID + "/" + taskId)
                .then()
                .statusCode(204);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .patch("/tasks/" + SEED_WS1_ID + "/" + taskId + "/toggle")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldBulkDeleteTasks() {
        String taskId1 = createTaskHelper("Bulk Delete 1");
        String taskId2 = createTaskHelper("Bulk Delete 2");

        TaskBulkDeleteRequest request = new TaskBulkDeleteRequest(
                List.of(UUID.fromString(taskId1), UUID.fromString(taskId2))
        );

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .delete("/tasks/" + SEED_WS1_ID + "/bulk")
                .then()
                .statusCode(204); // Očekáváme 204 No Content

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/tasks/" + SEED_WS1_ID + "/" + taskId1)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn400WhenBulkDeleteListIsEmpty() {
        TaskBulkDeleteRequest request = new TaskBulkDeleteRequest(List.of());

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .delete("/tasks/" + SEED_WS1_ID + "/bulk")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldCompleteAllTasks() {
        createTaskHelper("Task 1");
        createTaskHelper("Task 2");

        givenAuth(SEED_USER1_EMAIL)
                .queryParam("completed", true)
                .when()
                .patch("/tasks/" + SEED_WS1_ID + "/complete-all")
                .then()
                .statusCode(204);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/tasks/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data.completed", everyItem(is(true)));
    }

    @Test
    void shouldReturn403WhenCompletingAllTasksInForeignWorkspace() {
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .queryParam("completed", true)
                .when()
                .patch("/tasks/" + SEED_WS1_ID + "/complete-all")
                .then()
                .statusCode(403);
    }
}
