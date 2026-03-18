package com.mir.homesync.domain.workspace;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateMembersRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.test.context.jdbc.Sql;

import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;


@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class WorkspaceIntegrationTest extends BaseIntegrationTest {
    private final static String BASE_URI = "http://localhost";

    @LocalServerPort
    private int port;

    @BeforeEach
    public void configureRestAssured() {
        RestAssured.baseURI = BASE_URI;
        RestAssured.port = port;
    }

    @Test
    void shouldCreateNewWorkspace(){
        UUID existingUserId = UUID.fromString("fffd85db-55c5-4620-b7eb-73191a43533e");
        WorkspaceRequest request = new WorkspaceRequest("WS1", existingUserId, null, null);

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(201)
                .body("data.name", is("WS1"))
                .body("data.id", notNullValue());
    }

    @Test
    void shouldGetWorkspace(){
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        String existingUserId = "fffd85db-55c5-4620-b7eb-73191a43533e";

        given()
                .when()
                .get("/workspaces/"+existingWsId)
                .then()
                .statusCode(200)
                .body("data.id", is(existingWsId))
                .body("data.name", is("Workspace1"))
                .body("data.userIds", hasItem(existingUserId));
    }

    @Test
    void shouldGetAllWorkspacesByMember(){
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        String existingUserId = "fffd85db-55c5-4620-b7eb-73191a43533e";

        given()
                .when()
                .get("/workspaces/member/"+existingUserId)
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].id", is(existingWsId))
                .body("data[0].name", is("Workspace1"))
                .body("data[0].color", is(nullValue()));
    }

    @Test
    void shouldAddMembersToWorkspace(){
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        UUID existingUserId = UUID.fromString("f37322c7-af35-41ad-9af0-96124155a3c8");

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(existingUserId));

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/"+existingWsId+"/members")
                .then()
                .statusCode(204);

        given()
                .when()
                .get("/workspaces/member/"+existingUserId)
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].id", is(existingWsId))
                .body("data[0].name", is("Workspace1"))
                .body("data[0].color", is(nullValue()));

        given()
                .when()
                .get("/users/" + existingUserId)
                .then()
                .statusCode(200)
                .body("data.email", is("newuser@mail.com"))
                .body("data.name", is("NewUser"))
                .body("data.workspaceIds", hasItem(existingWsId));
    }

    @Test
    void shouldRemoveMembersFromWorkspace(){
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        UUID existingUserId = UUID.fromString("5fdba127-ab33-4881-bcf8-096e210fe7c9");

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(existingUserId));

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/workspaces/"+existingWsId+"/members")
                .then()
                .statusCode(204);

        given()
                .when()
                .get("/workspaces/member/"+existingUserId)
                .then()
                .statusCode(200)
                .body("data", is(empty()));

        given()
                .when()
                .get("/users/" + existingUserId)
                .then()
                .statusCode(200)
                .body("data.email", is("user2@mail.com"))
                .body("data.name", is("User2"))
                .body("data.workspaceIds", is(empty()));
    }

    @Test
    void shouldDeleteWorkspace() {
        String idToDelete = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";

        given()
                .when()
                .delete("/workspaces/" + idToDelete)
                .then()
                .statusCode(204);

        given()
                .when()
                .get("/workspaces/" + idToDelete)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldGetAllWorkspaceMembers() {
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        String user1Id = "fffd85db-55c5-4620-b7eb-73191a43533e";
        String user2Id = "5fdba127-ab33-4881-bcf8-096e210fe7c9";

        given()
                .when()
                .get("/workspaces/" + existingWsId + "/members")
                .then()
                .statusCode(200)
                .body("data", hasSize(2))
                .body("data.id", hasItems(user1Id, user2Id))
                .body("data.name", hasItems("User1", "User2"));
    }

    @Test
    void shouldReturn404WhenUserNotFound(){
        UUID invalidUserId = UUID.fromString("fffd85db-55c5-4620-b7eb-73191a435eee");
        WorkspaceRequest request = new WorkspaceRequest("WS1", invalidUserId, null, null);

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn400WhenNameIsBlank(){
        UUID existingUserId = UUID.fromString("fffd85db-55c5-4620-b7eb-73191a43533e");
        WorkspaceRequest request = new WorkspaceRequest(" ", existingUserId, null, null);

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn404WhenWorkspaceNotFound(){
        String invalidWsId = "d5e4b42d-3065-4b4e-9a8f-76db205daccc";

        given()
                .when()
                .get("/workspaces/"+invalidWsId)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldGetNoWorkspacesWhenMemberNotFound(){
        String invalidUserId = "fffd85db-55c5-4620-b7eb-73191a435eee";

        given()
                .when()
                .get("/workspaces/member/"+invalidUserId)
                .then()
                .statusCode(200)
                .body("data", hasSize(0));
    }

    @Test
    void shouldReturn404WhenAddingMembersWithInvalidIdToWorkspace(){
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        UUID invalidUserId = UUID.fromString("fffd85db-55c5-4620-b7eb-73191a435eee");

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(invalidUserId));

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/"+existingWsId+"/members")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn404WhenAddingMembersToWorkspaceWithInvalidId(){
        String invalidWsId = "d5e4b42d-3065-4b4e-9a8f-76db205daccc";
        UUID existingUserId = UUID.fromString("f37322c7-af35-41ad-9af0-96124155a3c8");

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(existingUserId));

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/"+invalidWsId+"/members")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturnBadRequestWhenAddingMoreThan50Members() {
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";

        List<UUID> tooManyUsers = Stream.generate(UUID::randomUUID)
                .limit(51)
                .toList();

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(tooManyUsers);

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/" + existingWsId + "/members")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn400WhenRemovingOwnerFromWorkspace(){
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        UUID ownerId = UUID.fromString("fffd85db-55c5-4620-b7eb-73191a43533e");

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(ownerId));

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/workspaces/"+existingWsId+"/members")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn404WhenGettingMembersOfNonExistingWorkspace() {
        String invalidWsId = "d5e4b42d-3065-4b4e-9a8f-76db205daccc";

        given()
                .when()
                .get("/workspaces/" + invalidWsId + "/members")
                .then()
                .statusCode(404);
    }
}
