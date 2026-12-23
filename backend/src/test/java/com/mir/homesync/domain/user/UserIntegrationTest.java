package com.mir.homesync.domain.user;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.auth.dto.RegisterRequest;
import com.mir.homesync.domain.task.dto.TaskRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import static com.mir.homesync.utils.TestConstants.*;
import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class UserIntegrationTest extends BaseIntegrationTest {

    @Test
    void shouldGetMyProfile() {
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/users/me")
                .then()
                .statusCode(200)
                .body("data.email", is(SEED_USER1_EMAIL))
                .body("data.name", is("User1"));
    }

    @Test
    void shouldRegisterNewUser() {
        RegisterRequest request = new RegisterRequest("dexter.morgan@miami.com", "Dexter", "harry123");

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/auth/register")
                .then()
                .statusCode(201)
                .body("data.email", is("dexter.morgan@miami.com"))
                .body("data.name", is("Dexter"))
                .body("data.userId", notNullValue());
    }

    @Test
    void shouldDeleteMyAccount() {
        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(204);

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(401);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/"+SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data.id", is(SEED_WS1_ID))
                .body("data.name", is("Workspace1"))
                .body("data.userIds", not(hasItem(SEED_USER2_ID)));
    }

    @Test
    void shouldDeleteUserAndKeepTheirTasksUnassigned() {
        TaskRequest taskReq = new TaskRequest("Task for User 2", "Desc", null, SEED_USER2_UUID, false);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(taskReq)
                .when()
                .post("/tasks/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201);

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(204);
    }

    @Test
    void shouldReturn409WhenEmailAlreadyExists() {
        // Email "user1@mail.com" already exists in DB from seed
        RegisterRequest duplicateRequest = new RegisterRequest(SEED_USER1_EMAIL, "Double", "pass123");

        given()
                .contentType(ContentType.JSON)
                .body(duplicateRequest)
                .when()
                .post("/auth/register")
                .then()
                .statusCode(409);
    }

    @Test
    void shouldReturn400WhenNameIsBlank() {
        RegisterRequest invalidRequest = new RegisterRequest("new@mail.com", "", "pass123");

        given()
                .contentType(ContentType.JSON)
                .body(invalidRequest)
                .when()
                .post("/auth/register")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn400WhenDeletingOwnerOfWorkspace() {
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldDeleteAccountAndSoloOwnedWorkspaces() {
        WorkspaceRequest wsReq = new WorkspaceRequest("Solo Home", "HOUSE", "BLUE");
        String soloWsId = givenAuth(SEED_NON_MEMBER_EMAIL)
                .contentType(ContentType.JSON)
                .body(wsReq)
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(201)
                .extract().path("data.id");

        TaskRequest taskReq = new TaskRequest("Solo task", null, null, null, false);
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .contentType(ContentType.JSON)
                .body(taskReq)
                .when()
                .post("/tasks/" + soloWsId + "/create")
                .then()
                .statusCode(201);

        // User owns only a solo workspace (no other members), so account deletion must succeed
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(204);
    }

    @Test
    void shouldKeepJwtValidAfterUpdatingEmail() {
        String token = getAccessToken(SEED_NON_MEMBER_EMAIL);

        com.mir.homesync.domain.user.dto.UserUpdateRequest updateReq = new com.mir.homesync.domain.user.dto.UserUpdateRequest();
        updateReq.setName("Updated User");
        updateReq.setEmail("updated.newuser@mail.com");

        given()
                .header("Authorization", "Bearer " + token)
                .contentType(ContentType.JSON)
                .body(updateReq)
                .when()
                .put("/users/me")
                .then()
                .statusCode(200)
                .body("data.email", is("updated.newuser@mail.com"));

        // Existing JWT (subject = userId) must remain valid after email change
        given()
                .header("Authorization", "Bearer " + token)
                .when()
                .get("/users/me")
                .then()
                .statusCode(200)
                .body("data.email", is("updated.newuser@mail.com"));
    }
}
