package com.mir.homesync.auth;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.auth.dto.LoginRequest;
import com.mir.homesync.auth.dto.LogoutRequest;
import com.mir.homesync.auth.dto.RegisterRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.test.context.jdbc.Sql;

import static com.mir.homesync.utils.TestConstants.TEST_PASSWORD;
import static io.restassured.RestAssured.given;
import static org.assertj.core.api.AssertionsForClassTypes.assertThat;
import static org.hamcrest.Matchers.*;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class AuthIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Test
    void shouldRegisterAndThenLogin() {
        RegisterRequest regRequest = new RegisterRequest("test@mail.com", "Test User", TEST_PASSWORD);

        // Register
        given()
                .contentType(ContentType.JSON)
                .body(regRequest)
                .when()
                .post("/auth/register")
                .then()
                .statusCode(201);

        // Login
        LoginRequest loginRequest = new LoginRequest("test@mail.com", TEST_PASSWORD, false);
        given()
                .contentType(ContentType.JSON)
                .body(loginRequest)
                .when()
                .post("/auth/login")
                .then()
                .statusCode(200)
                .body("data.accessToken", notNullValue())
                .body("data.email", is("test@mail.com"));
    }

    @Test
    void shouldLogoutAndDeleteTokenFromDb(){
        RegisterRequest regRequest = new RegisterRequest("logout.test@mail.com", "Logout Tester", TEST_PASSWORD);
        given()
                .contentType(ContentType.JSON)
                .body(regRequest)
                .post("/auth/register");

        LoginRequest loginRequest = new LoginRequest("logout.test@mail.com", TEST_PASSWORD, false);
        String refreshToken = given()
                .contentType(ContentType.JSON)
                .body(loginRequest)
                .when()
                .post("/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("data.refreshToken");

        assertThat(refreshTokenRepository.findByToken(refreshToken)).isPresent();

        LogoutRequest logoutRequest = new LogoutRequest(refreshToken);
        given()
                .contentType(ContentType.JSON)
                .body(logoutRequest)
                .when()
                .post("/auth/logout")
                .then()
                .statusCode(204);

        assertThat(refreshTokenRepository.findByToken(refreshToken)).isEmpty();
    }
}