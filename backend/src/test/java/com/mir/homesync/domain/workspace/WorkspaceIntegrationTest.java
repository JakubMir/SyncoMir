package com.mir.homesync.domain.workspace;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateMembersRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import java.util.List;
import java.util.UUID;
import java.util.stream.Stream;

import static org.hamcrest.Matchers.*;


@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class WorkspaceIntegrationTest extends BaseIntegrationTest {

    @Test
    void shouldCreateNewWorkspace(){
        WorkspaceRequest request = new WorkspaceRequest("WS1", null, null);

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
                .when()
                .get("/workspaces/mine")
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

        givenAuth("user1@mail.com")
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/"+existingWsId+"/members")
                .then()
                .statusCode(204);

        givenAuth("newuser@mail.com")
                .when()
                .get("/workspaces/mine")
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].id", is(existingWsId))
                .body("data[0].name", is("Workspace1"))
                .body("data[0].color", is(nullValue()));

        givenAuth("newuser@mail.com")
                .when()
                .get("/users/me")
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

        givenAuth("user1@mail.com")
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/workspaces/"+existingWsId+"/members")
                .then()
                .statusCode(204);

        givenAuth("user2@mail.com")
                .when()
                .get("/workspaces/mine")
                .then()
                .statusCode(200)
                .body("data", is(empty()));

        givenAuth("user2@mail.com")
                .when()
                .get("/users/me")
                .then()
                .statusCode(200)
                .body("data.email", is("user2@mail.com"))
                .body("data.name", is("User2"))
                .body("data.workspaceIds", is(empty()));
    }

    @Test
    void shouldDeleteWorkspace() {
        String idToDelete = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";

        givenAuth("user2@mail.com")
                .when()
                .delete("/workspaces/" + idToDelete)
                .then()
                .statusCode(403);

        givenAuth("user1@mail.com")
                .when()
                .delete("/workspaces/" + idToDelete)
                .then()
                .statusCode(204);

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
                .when()
                .get("/workspaces/" + existingWsId + "/members")
                .then()
                .statusCode(200)
                .body("data", hasSize(2))
                .body("data.id", hasItems(user1Id, user2Id))
                .body("data.name", hasItems("User1", "User2"));
    }

    @Test
    void shouldReturn400WhenNameIsBlank(){
        WorkspaceRequest request = new WorkspaceRequest(" ", null, null);

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
                .when()
                .get("/workspaces/"+invalidWsId)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn404WhenAddingMembersWithInvalidIdToWorkspace(){
        String existingWsId = "d5e4b42d-3065-4b4e-9a8f-76db205da41c";
        UUID invalidUserId = UUID.fromString("fffd85db-55c5-4620-b7eb-73191a435eee");

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(invalidUserId));

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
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

        givenAuth("user1@mail.com")
                .when()
                .get("/workspaces/" + invalidWsId + "/members")
                .then()
                .statusCode(404);
    }
}
