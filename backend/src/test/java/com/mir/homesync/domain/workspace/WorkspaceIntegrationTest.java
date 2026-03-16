package com.mir.homesync.domain.workspace;

import com.mir.homesync.BaseIntegrationTest;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.boot.test.web.server.LocalServerPort;

import java.util.UUID;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;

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
}
