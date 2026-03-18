package com.mir.homesync.domain.user;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.user.dto.UserRequest;
import com.mir.homesync.domain.user.dto.UserSearchRequest;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.jdbc.Sql;

import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;


@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class UserIntegrationTest extends BaseIntegrationTest {

    private final static String BASE_URI = "http://localhost";

    @LocalServerPort
    private int port;

    @BeforeEach
    public void configureRestAssured() {
        RestAssured.baseURI = BASE_URI;
        RestAssured.port = port;
    }

    @Test
    void shouldGetStaticUser() {
        String existingUserId = "fffd85db-55c5-4620-b7eb-73191a43533e";
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";

        given()
                .when()
                .get("/users/" + existingUserId)
                .then()
                .statusCode(200)
                .body("data.email", is("user1@mail.com"))
                .body("data.name", is("User1"))
                .body("data.workspaceIds", hasSize(1))
                .body("data.workspaceIds[0]", is(existingWsId));
    }

    @Test
    void shouldRegisterNewUser() {
        UserRequest request = new UserRequest("dexter.morgan@miami.com", "Dexter", "harry123");

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/users/register")
                .then()
                .statusCode(201)
                .body("data.email", is("dexter.morgan@miami.com"))
                .body("data.name", is("Dexter"))
                .body("data.id", notNullValue());
    }

    @Test
    void shouldSearchUser() {
        UserSearchRequest search = new UserSearchRequest("user2@mail.com");

        given()
                .contentType(ContentType.JSON)
                .body(search)
                .when()
                .post("/users/search")
                .then()
                .statusCode(200)
                .body("data.name", is("User2"));
    }

    @Test
    void shouldDeleteUser() {
        String idToDelete = "5fdba127-ab33-4881-bcf8-096e210fe7c9"; // user2
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";

        given()
                .when()
                .delete("/users/" + idToDelete)
                .then()
                .statusCode(204);

        given()
                .when()
                .get("/users/" + idToDelete)
                .then()
                .statusCode(404);


        given()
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

        given()
                .when()
                .get("/users/" + randomId)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn409WhenEmailAlreadyExists() {
        // Email "user1@mail.com" already exists in DB from seed
        UserRequest duplicateRequest = new UserRequest("user1@mail.com", "Double", "pass123");

        given()
                .contentType(ContentType.JSON)
                .body(duplicateRequest)
                .when()
                .post("/users/register")
                .then()
                .statusCode(409);
    }

    @Test
    void shouldReturn400WhenNameIsBlank() {
        UserRequest invalidRequest = new UserRequest("new@mail.com", "", "pass123");

        given()
                .contentType(ContentType.JSON)
                .body(invalidRequest)
                .when()
                .post("/users/register")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn404WhenSearchingNonExistingEmail() {
        UserSearchRequest searchRequest = new UserSearchRequest("nobody@exists.com");

        given()
                .contentType(ContentType.JSON)
                .body(searchRequest)
                .when()
                .post("/users/search")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn400WhenDeletingOwnerOfWorkspace() {
        String idToDelete = "fffd85db-55c5-4620-b7eb-73191a43533e"; // user1

        given()
                .when()
                .delete("/users/" + idToDelete)
                .then()
                .statusCode(400);
    }
}
