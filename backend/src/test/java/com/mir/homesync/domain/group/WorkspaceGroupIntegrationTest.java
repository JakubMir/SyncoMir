package com.mir.homesync.domain.group;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.group.dto.WorkspaceGroupRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateMembersRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.jdbc.Sql;

import java.util.List;
import java.util.UUID;

import static com.mir.homesync.utils.TestConstants.*;
import static io.restassured.RestAssured.given;
import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.*;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class WorkspaceGroupIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private WorkspaceGroupRepository workspaceGroupRepository;

    private UUID createWorkspace(String email, String name) {
        String id = givenAuth(email)
                .contentType(ContentType.JSON)
                .body(new WorkspaceRequest(name, "HOUSE", "BLUE"))
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(201)
                .extract().path("data.id");
        return UUID.fromString(id);
    }

    private void addMember(String ownerEmail, UUID workspaceId, String memberEmail) {
        WorkspaceUpdateMembersRequest req = new WorkspaceUpdateMembersRequest();
        req.setEmails(List.of(memberEmail));
        givenAuth(ownerEmail)
                .contentType(ContentType.JSON)
                .body(req)
                .when()
                .post("/workspaces/" + workspaceId + "/members")
                .then()
                .statusCode(204);
    }

    private void removeMember(String callerEmail, UUID workspaceId, String memberEmail) {
        WorkspaceUpdateMembersRequest req = new WorkspaceUpdateMembersRequest();
        req.setEmails(List.of(memberEmail));
        givenAuth(callerEmail)
                .contentType(ContentType.JSON)
                .body(req)
                .when()
                .patch("/workspaces/" + workspaceId + "/members")
                .then()
                .statusCode(204);
    }

    @Test
    void shouldCreateListUpdateAndDeleteGroup() {
        UUID ws2 = createWorkspace(SEED_USER1_EMAIL, "Chata");
        addMember(SEED_USER1_EMAIL, ws2, SEED_USER2_EMAIL);

        // Non-owner member (USER2) can create a group of workspaces they belong to
        WorkspaceGroupRequest createReq = new WorkspaceGroupRequest(
                "Domacnosti", "HOUSE", "GREEN", false,
                List.of(UUID.fromString(SEED_WS1_ID), ws2)
        );

        String groupId = givenAuth(SEED_USER2_EMAIL)
                .contentType(ContentType.JSON)
                .body(createReq)
                .when()
                .post("/groups/create")
                .then()
                .statusCode(201)
                .body("data.name", is("Domacnosti"))
                .body("data.shared", is(false))
                .body("data.ownerId", is(SEED_USER2_ID))
                .body("data.workspaces", hasSize(2))
                .extract().path("data.id");

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].id", is(groupId));

        WorkspaceGroupRequest updateReq = new WorkspaceGroupRequest(
                "Vsechny Domy", "BUILDING", "PURPLE", true,
                List.of(UUID.fromString(SEED_WS1_ID), ws2)
        );
        givenAuth(SEED_USER2_EMAIL)
                .contentType(ContentType.JSON)
                .body(updateReq)
                .when()
                .put("/groups/" + groupId)
                .then()
                .statusCode(200)
                .body("data.name", is("Vsechny Domy"))
                .body("data.shared", is(true));

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/groups/" + groupId)
                .then()
                .statusCode(204);

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(0));
    }

    @Test
    void shouldRejectInvalidWorkspaceCountsAndDuplicates() {
        UUID ws1 = UUID.fromString(SEED_WS1_ID);
        UUID wsOwnedByNewUser = createWorkspace(SEED_NON_MEMBER_EMAIL, "Foreign");

        // Duplicate workspace IDs [ws1, ws1] -> 400
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("Dup", "HOUSE", "BLUE", false, List.of(ws1, ws1)))
                .when()
                .post("/groups/create")
                .then()
                .statusCode(400);

        // Fewer than 2 workspaces -> 400
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("One", "HOUSE", "BLUE", false, List.of(ws1)))
                .when()
                .post("/groups/create")
                .then()
                .statusCode(400);

        // Non-member workspace -> 403
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("Forbidden", "HOUSE", "BLUE", false, List.of(ws1, wsOwnedByNewUser)))
                .when()
                .post("/groups/create")
                .then()
                .statusCode(403);
    }

    @Test
    void shouldDynamicallyShowAndHideSharedGroupBasedOnWorkspaceMemberships() {
        UUID ws1 = UUID.fromString(SEED_WS1_ID); // USER1 + USER2
        UUID ws2 = createWorkspace(SEED_USER1_EMAIL, "Chata"); // USER1 only
        UUID ws3 = createWorkspace(SEED_USER1_EMAIL, "Prace"); // USER1 only

        String groupId = givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("Vse", "HOUSE", "BLUE", true, List.of(ws1, ws2, ws3)))
                .when()
                .post("/groups/create")
                .then()
                .statusCode(201)
                .extract().path("data.id");

        // USER2 only belongs to ws1 (< 2) -> group hidden & GET returns 403
        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(0));

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups/" + groupId)
                .then()
                .statusCode(403);

        // Add USER2 to ws2 -> now member of ws1 + ws2 (>= 2) -> sees group with ONLY [ws1, ws2] (never ws3)
        addMember(SEED_USER1_EMAIL, ws2, SEED_USER2_EMAIL);

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].workspaces", hasSize(2))
                .body("data[0].workspaces.id", containsInAnyOrder(ws1.toString(), ws2.toString()))
                .body("data[0].workspaces.id", not(hasItem(ws3.toString())));

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups/" + groupId)
                .then()
                .statusCode(200)
                .body("data.workspaces", hasSize(2));

        // Remove USER2 from ws2 -> hidden again
        removeMember(SEED_USER1_EMAIL, ws2, SEED_USER2_EMAIL);

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(0));

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups/" + groupId)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldReturn403ForMissingOrPrivateGroupAndBlockNonOwnerMutations() {
        UUID ws1 = UUID.fromString(SEED_WS1_ID);
        UUID ws2 = createWorkspace(SEED_USER1_EMAIL, "Chata");
        addMember(SEED_USER1_EMAIL, ws2, SEED_USER2_EMAIL);

        String groupId = givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("Private", "HOUSE", "BLUE", false, List.of(ws1, ws2)))
                .when()
                .post("/groups/create")
                .then()
                .statusCode(201)
                .extract().path("data.id");

        // Missing ID -> uniform 403
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/groups/" + UUID.randomUUID())
                .then()
                .statusCode(403);

        // Private group -> 403 for USER2
        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups/" + groupId)
                .then()
                .statusCode(403);

        // Non-owner cannot PUT or DELETE
        givenAuth(SEED_USER2_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("Hijack", "HOUSE", "RED", true, List.of(ws1, ws2)))
                .when()
                .put("/groups/" + groupId)
                .then()
                .statusCode(403);

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/groups/" + groupId)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldPruneWorkspaceWhenGroupOwnerLeavesWorkspace() {
        UUID ws1 = UUID.fromString(SEED_WS1_ID); // owned by USER1, USER2 is member
        UUID ws2 = createWorkspace(SEED_USER2_EMAIL, "User2 Home");
        addMember(SEED_USER2_EMAIL, ws2, SEED_USER1_EMAIL);

        // USER2 creates shared group [ws1, ws2]
        String groupId = givenAuth(SEED_USER2_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("Both", "HOUSE", "BLUE", true, List.of(ws1, ws2)))
                .when()
                .post("/groups/create")
                .then()
                .statusCode(201)
                .extract().path("data.id");

        // USER1 sees it before USER2 leaves ws1
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(1));

        // USER2 leaves ws1 -> ws1 must be pruned from USER2's group
        removeMember(SEED_USER2_EMAIL, ws1, SEED_USER2_EMAIL);

        // USER2 (owner) still sees degraded group with only [ws2]
        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/groups/" + groupId)
                .then()
                .statusCode(200)
                .body("data.workspaces", hasSize(1))
                .body("data.workspaces[0].id", is(ws2.toString()));

        // USER1 no longer meets >= 2 workspaces -> hidden
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(0));
    }

    @Test
    void shouldAllowDeletingAccountThatOwnsGroups() {
        UUID ws1 = UUID.fromString(SEED_WS1_ID); // owned by USER1, USER2 is member
        UUID ws2 = createWorkspace(SEED_USER1_EMAIL, "Shared 2");
        addMember(SEED_USER1_EMAIL, ws2, SEED_USER2_EMAIL);

        // USER2 owns a shared group referencing [ws1, ws2] (where USER1 is also a member)
        givenAuth(SEED_USER2_EMAIL)
                .contentType(ContentType.JSON)
                .body(new WorkspaceGroupRequest("My Group", "HOUSE", "BLUE", true, List.of(ws1, ws2)))
                .when()
                .post("/groups/create")
                .then()
                .statusCode(201);

        assertThat(workspaceGroupRepository.count()).isEqualTo(1);

        // Owning a shared group must NOT block account deletion and must cascade-delete the group
        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/users/me")
                .then()
                .statusCode(204);

        assertThat(workspaceGroupRepository.count()).isZero();

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/groups")
                .then()
                .statusCode(200)
                .body("data", hasSize(0));
    }
}
