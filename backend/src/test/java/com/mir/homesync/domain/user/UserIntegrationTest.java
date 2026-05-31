package com.mir.homesync.domain.user;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.auth.dto.RegisterRequest;
import com.mir.homesync.domain.user.dto.UserSearchRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class UserIntegrationTest extends BaseIntegrationTest {

    @Test
    void shouldGetMyProfile() {
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";

        givenAuth("user1@mail.com")
                .when()
                .get("/users/me")
                .then()
                .statusCode(200)
                .body("data.email", is("user1@mail.com"))
                .body("data.name", is("User1"))
                .body("data.workspaceIds", hasSize(1))
                .body("data.workspaceIds[0]", is(existingWsId));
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
    void anyoneShouldSearchUser() {
        UserSearchRequest search = new UserSearchRequest("user2@mail.com");

        givenAuth("user2@mail.com")
                .contentType(ContentType.JSON)
                .body(search)
                .when()
                .post("/users/search")
                .then()
                .statusCode(200)
                .body("data.name", is("User2"));
    }

    @Test
    void shouldDeleteMyAccount() {
        String user2 = "user2@mail.com";
        String user1 = "user1@mail.com";
        String idToDelete = "5fdba127-ab33-4881-bcf8-096e210fe7c9"; // user2
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";

        givenAuth(user2)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(204);

        givenAuth(user2)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(401);

        givenAuth(user1)
                .when()
                .get("/workspaces/"+existingWsId)
                .then()
                .statusCode(200)
                .body("data.id", is(existingWsId))
                .body("data.name", is("Workspace1"))
                .body("data.userIds", not(hasItem(idToDelete)));
    }

    @Test
    void shouldReturn404WhenUserNotFound() {
        UUID randomId = UUID.randomUUID();

        givenAuth("user1@mail.com")
                .when()
                .get("/users/" + randomId)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn409WhenEmailAlreadyExists() {
        // Email "user1@mail.com" already exists in DB from seed
        RegisterRequest duplicateRequest = new RegisterRequest("user1@mail.com", "Double", "pass123");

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
    void shouldReturn404WhenSearchingNonExistingEmail() {
        UserSearchRequest searchRequest = new UserSearchRequest("nobody@exists.com");

        givenAuth("user1@mail.com")
                .contentType(ContentType.JSON)
                .body(searchRequest)
                .when()
                .post("/users/search")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn400WhenDeletingOwnerOfWorkspace() {
        givenAuth("user1@mail.com")
                .when()
                .delete("/users/me")
                .then()
                .statusCode(400);
    }
}
