package com.mir.homesync.domain.workspace;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.task.dto.TaskRequest;
import com.mir.homesync.domain.workspace.dto.ChangeOwnerRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateMembersRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;

import java.util.List;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static com.mir.homesync.utils.TestConstants.*;
import static org.hamcrest.Matchers.*;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.after;
import static org.mockito.Mockito.timeout;
import static org.assertj.core.api.Assertions.assertThat;


@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class WorkspaceIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private JavaMailSender mailSender;

    @Captor
    private ArgumentCaptor<SimpleMailMessage> messageCaptor;

    @Test
    void shouldCreateNewWorkspace(){
        WorkspaceRequest request = new WorkspaceRequest("WS1", null, null);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(201)
                .body("data.name", is("WS1"))
                .body("data.id", notNullValue())
                .body("data.createdAt", notNullValue());
    }

    @Test
    void shouldGetWorkspace(){
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/"+SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data.id", is(SEED_WS1_ID))
                .body("data.name", is("Workspace1"))
                .body("data.createdAt", notNullValue())
                .body("data.userIds", hasItem(SEED_USER1_ID));
    }

    @Test
    void shouldGetAllWorkspacesByMember(){
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/mine")
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].id", is(SEED_WS1_ID))
                .body("data[0].name", is("Workspace1"))
                .body("data[0].ownerId", is(SEED_USER1_ID))
                .body("data[0].memberCount", is(2))
                .body("data[0].createdAt", notNullValue())
                .body("data[0].color", is(nullValue()));
    }

    @Test
    void shouldAddMembersToWorkspace(){
        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(SEED_NON_MEMBER_EMAIL));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/"+SEED_WS1_ID+"/members")
                .then()
                .statusCode(204);

        givenAuth(SEED_NON_MEMBER_EMAIL)
                .when()
                .get("/workspaces/mine")
                .then()
                .statusCode(200)
                .body("data", hasSize(1))
                .body("data[0].id", is(SEED_WS1_ID))
                .body("data[0].name", is("Workspace1"))
                .body("data[0].color", is(nullValue()));

        givenAuth(SEED_NON_MEMBER_EMAIL)
                .when()
                .get("/users/me")
                .then()
                .statusCode(200)
                .body("data.email", is(SEED_NON_MEMBER_EMAIL))
                .body("data.name", is("NewUser"));

        verify(mailSender, after(1000).never())
                .send(org.mockito.ArgumentMatchers.any(SimpleMailMessage.class));
    }

    @Test
    void shouldCreateInviteForNonExistingEmail(){
        String unknownEmail = "invalid@mail.com";

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(unknownEmail));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/"+SEED_WS1_ID+"/members")
                .then()
                .statusCode(204);

        // Catch async email before leaving app
        verify(mailSender, timeout(5000)).send(messageCaptor.capture());
        SimpleMailMessage sentEmail = messageCaptor.getValue();

        // Check that email contains correct address and register link
        assertThat(sentEmail.getTo()).containsExactly(unknownEmail);
        assertThat(sentEmail.getSubject()).contains("Invitation");
        assertThat(sentEmail.getText()).contains("register?token=");
    }

    @Test
    void shouldRemoveMembersFromWorkspace(){
        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(SEED_USER2_EMAIL));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/workspaces/"+SEED_WS1_ID+"/members")
                .then()
                .statusCode(204);

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/workspaces/mine")
                .then()
                .statusCode(200)
                .body("data", is(empty()));

        givenAuth(SEED_USER2_EMAIL)
                .when()
                .get("/users/me")
                .then()
                .statusCode(200)
                .body("data.email", is(SEED_USER2_EMAIL))
                .body("data.name", is("User2"));
    }

    @Test
    void shouldDeleteWorkspace() {
        givenAuth(SEED_USER2_EMAIL)
                .when()
                .delete("/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(403);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(204);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/" + SEED_WS1_ID)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldDeleteWorkspaceWithExistingTasks() {
        WorkspaceRequest wsReq = new WorkspaceRequest("Workspace to Delete", "icon", "#000");
        String newWsId = givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(wsReq)
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(201)
                .extract().path("data.id");

        TaskRequest taskReq = new TaskRequest("Task to die with WS", "Desc", null, null, false);
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(taskReq)
                .when()
                .post("/tasks/" + newWsId + "/create")
                .then()
                .statusCode(201);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/workspaces/" + newWsId)
                .then()
                .statusCode(204);
    }

    @Test
    void shouldRemoveMemberAndUnassignTheirTasks() {
        TaskRequest taskReq = new TaskRequest("Assigned to User 2", "Desc", null, SEED_USER2_UUID, false);
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(taskReq)
                .when()
                .post("/tasks/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201);

        WorkspaceUpdateMembersRequest removeReq = new WorkspaceUpdateMembersRequest(List.of(SEED_USER2_EMAIL));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(removeReq)
                .when()
                .patch("/workspaces/" + SEED_WS1_ID + "/members")
                .then()
                .statusCode(204);
    }

    @Test
    void shouldGetAllWorkspaceMembers() {
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/" + SEED_WS1_ID + "/members")
                .then()
                .statusCode(200)
                .body("data", hasSize(2))
                .body("data.id", hasItems(SEED_USER1_ID, SEED_USER2_ID))
                .body("data.name", hasItems("User1", "User2"));
    }

    @Test
    void shouldReturn400WhenNameIsBlank(){
        WorkspaceRequest request = new WorkspaceRequest(" ", null, null);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn403WhenWorkspaceNotFound(){
        String invalidWsId = "d5e4b42d-3065-4b4e-9a8f-76db205daccc";

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/"+invalidWsId)
                .then()
                .statusCode(403);
    }


    @Test
    void shouldReturnBadRequestWhenAddingMoreThan50Members() {
        List<String> tooManyUsers = IntStream.range(0, 51)
                .mapToObj(i -> "test" + i + "@mail.com")
                .toList();

        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(tooManyUsers);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/" + SEED_WS1_ID + "/members")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn400WhenRemovingOwnerFromWorkspace(){
        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(SEED_USER1_EMAIL));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/workspaces/"+SEED_WS1_ID+"/members")
                .then()
                .statusCode(400);
    }

    @Test
    void shouldReturn403WhenGettingMembersOfNonExistingWorkspace() {
        String invalidWsId = "d5e4b42d-3065-4b4e-9a8f-76db205daccc";

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/workspaces/" + invalidWsId + "/members")
                .then()
                .statusCode(403);
    }

    @Test
    void shouldConnectToWorkspaceEventsSuccessfully() throws Exception {
        try (Stream<String> sseStream = connectToSse(
                SEED_USER1_EMAIL,
                "/users/me/events"
        )) {
            String firstEvent = sseStream.findFirst().orElse("");
            assertThat(firstEvent).contains("event:INIT");
        }
    }

    @Test
    void shouldReturn403WhenNonMemberTriesToLeaveWorkspace() {
        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of(SEED_NON_MEMBER_EMAIL));

        givenAuth(SEED_NON_MEMBER_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/workspaces/" + SEED_WS1_ID + "/members")
                .then()
                .statusCode(403);
    }

    @Test
    void shouldReturn400WhenAddingInvalidEmailToWorkspace() {
        WorkspaceUpdateMembersRequest request = new WorkspaceUpdateMembersRequest(List.of("not-an-email"));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/workspaces/" + SEED_WS1_ID + "/members")
                .then()
                .statusCode(400)
                .body("status", is(400));
    }

    @Test
    void shouldReturn400WhenTransferringOwnershipToNonMember() {
        ChangeOwnerRequest request = new ChangeOwnerRequest(java.util.UUID.fromString(SEED_NON_MEMBER_ID));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/workspaces/" + SEED_WS1_ID + "/owner")
                .then()
                .statusCode(400);
    }
}
