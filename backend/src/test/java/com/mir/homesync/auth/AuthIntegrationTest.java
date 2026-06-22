package com.mir.homesync.auth;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceInvite;
import com.mir.homesync.domain.workspace.WorkspaceInviteRepository;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.utils.TestConstants;
import com.mir.homesync.utils.helpers.AuthUtils;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;
import org.springframework.web.client.RestTemplate;

import static com.mir.homesync.utils.TestConstants.*;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static com.mir.homesync.utils.TestConstants.*;
import static io.restassured.RestAssured.given;
import static org.assertj.core.api.AssertionsForClassTypes.assertThat;
import static org.hamcrest.Matchers.*;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class AuthIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private RestTemplate restTemplate;

    @MockitoBean
    private JavaMailSender mailSender;

    @Captor
    private ArgumentCaptor<SimpleMailMessage> messageCaptor;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private WorkspaceRepository workspaceRepository;

    @Autowired
    private WorkspaceInviteRepository inviteRepository;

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
    void shouldRegisterUserAndProcessInviteToken() {
        Workspace workspace = workspaceRepository.findById(SEED_WS1_UUID).orElseThrow();

        // Create invite for new mail
        String newEmail = "invited.member@test.com";
        String rawToken = UUID.randomUUID().toString();

        WorkspaceInvite invite = WorkspaceInvite.builder()
                .workspace(workspace)
                .email(newEmail)
                .token(rawToken)
                .expiresAt(Instant.now().plus(1, ChronoUnit.DAYS))
                .build();
        inviteRepository.save(invite);

        RegisterRequest regRequest = new RegisterRequest(newEmail, "Invited Member", TEST_PASSWORD);
        regRequest.setToken(rawToken);

        given()
                .contentType(ContentType.JSON)
                .body(regRequest)
                .when()
                .post("/auth/register")
                .then()
                .statusCode(201)
                .body("data.accessToken", notNullValue());

        // Verify that user was created
        User savedUser = userRepository.findByEmail(newEmail).orElseThrow();
        assertThat(savedUser).isNotNull();

        // Verify token cleanup
        assertThat(inviteRepository.findByToken(rawToken)).isEmpty();

        // Verify that user was added to the Workspace1
        // Use method with JOIN FETCH to avoid lazy init exception crash
        Workspace updatedWorkspace = workspaceRepository.findByIdWithMembers(SEED_WS1_UUID).orElseThrow();

        boolean isMember = updatedWorkspace.getMembers().stream()
                .anyMatch(member -> member.getEmail().equals(newEmail));
        assertThat(isMember).isTrue();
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

        String hashedTokenForDb = AuthUtils.hashToken(refreshToken);

        assertThat(refreshTokenRepository.findByToken(hashedTokenForDb)).isPresent();

        LogoutRequest logoutRequest = new LogoutRequest(refreshToken);
        given()
                .contentType(ContentType.JSON)
                .body(logoutRequest)
                .when()
                .post("/auth/logout")
                .then()
                .statusCode(204);

        assertThat(refreshTokenRepository.findByToken(hashedTokenForDb)).isEmpty();
    }

    @Test
    void shouldLoginWithGoogleAndCreateNewUser() throws Exception {
        // Set up mocked Google response
        Map<String, Object> fakeGoogleResponse = new HashMap<>();
        fakeGoogleResponse.put("email", TEST_GOOGLE_ACC_EMAIL);
        fakeGoogleResponse.put("name", TEST_GOOGLE_ACC_NAME);

        ResponseEntity<Map> fakeResponseEntity = new ResponseEntity<>(fakeGoogleResponse, HttpStatus.OK);

        // Return mock response when RestTemplate is called
        when(restTemplate.exchange(
                eq("https://www.googleapis.com/oauth2/v3/userinfo"),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                eq(Map.class)
        )).thenReturn(fakeResponseEntity);

        // Mock frontend request
        GoogleLoginRequest request = new GoogleLoginRequest("super-secret-token-from-frontend");

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/auth/google")
                .then()
                .statusCode(200)
                // Verify that response matches mock token data
                .body("data.email", is(TEST_GOOGLE_ACC_EMAIL))
                .body("data.name", is(TEST_GOOGLE_ACC_NAME))
                // Check token swap and internal token generation
                .body("data.accessToken", notNullValue())
                .body("data.refreshToken", notNullValue());

        // User must exist in DB
        assertThat(userRepository.findByEmail(TEST_GOOGLE_ACC_EMAIL)).isPresent();
    }

    @Test
    void shouldCompleteFullPasswordResetFlow() {
        // Register user
        RegisterRequest regRequest = new RegisterRequest("reset.test@mail.com", "Reset Tester", TEST_PASSWORD);
        given()
                .contentType(ContentType.JSON)
                .body(regRequest)
                .post("/auth/register");

        // Reset password to email
        ForgotPasswordRequest forgotRequest = new ForgotPasswordRequest();
        forgotRequest.setEmail("reset.test@mail.com");

        given()
                .contentType(ContentType.JSON)
                .body(forgotRequest)
                .when()
                .post("/auth/forgot-password")
                .then()
                .statusCode(204);

        // Catch email before leaving app
        verify(mailSender).send(messageCaptor.capture());
        SimpleMailMessage sentEmail = messageCaptor.getValue();

        // Get token from mail
        String emailText = sentEmail.getText();
        String plainToken = emailText.split("token=")[1].split("\n")[0].trim();

        // Send new password with our token
        ResetPasswordRequest resetRequest = new ResetPasswordRequest();
        resetRequest.setToken(plainToken);
        resetRequest.setNewPassword("NoveHeslo123");

        given()
                .contentType(ContentType.JSON)
                .body(resetRequest)
                .when()
                .post("/auth/reset-password")
                .then()
                .statusCode(204);

        // Try login with new password
        LoginRequest loginRequest = new LoginRequest("reset.test@mail.com", "NoveHeslo123", false);
        given()
                .contentType(ContentType.JSON)
                .body(loginRequest)
                .when()
                .post("/auth/login")
                .then()
                .statusCode(200);
    }

    @Test
    void shouldRefreshTokenAndRotateIt() {
        LoginRequest loginRequest = new LoginRequest(SEED_USER1_EMAIL, TEST_PASSWORD, false);

        String originalRefreshToken = given()
                .contentType(ContentType.JSON)
                .body(loginRequest)
                .when()
                .post("/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .path("data.refreshToken");

        // Check if original token is in db
        String hashedOldToken = AuthUtils.hashToken(originalRefreshToken);
        assertThat(refreshTokenRepository.findByToken(hashedOldToken)).isPresent();

        // Ask for new token via original token
        RefreshTokenRequest refreshReq = new RefreshTokenRequest();
        refreshReq.setRefreshToken(originalRefreshToken);

        String newRefreshToken = given()
                .contentType(ContentType.JSON)
                .body(refreshReq)
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(200)
                // Check we have new access and refresh token
                .body("data.accessToken", notNullValue())
                .body("data.refreshToken", notNullValue())
                // New token cannot be same as old token
                .body("data.refreshToken", not(equalTo(originalRefreshToken)))
                .extract()
                .path("data.refreshToken");

        // Verify token rotation in db
        // Old token must be deleted
        assertThat(refreshTokenRepository.findByToken(hashedOldToken)).isEmpty();

        // New token must be saved
        String hashedNewToken = AuthUtils.hashToken(newRefreshToken);
        assertThat(refreshTokenRepository.findByToken(hashedNewToken)).isPresent();
    }

    @Test
    void shouldFailRefreshWithInvalidToken() {
        // Create request with invalid token
        RefreshTokenRequest refreshReq = new RefreshTokenRequest();
        refreshReq.setRefreshToken("fake-or-manipulated-token-12345");

        // Backend must throw 401 Unauthorized exception
        given()
                .contentType(ContentType.JSON)
                .body(refreshReq)
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(401);
    }

    @Test
    void shouldFailRefreshAndCleanupExpiredToken() {
        // Get existing user
        User user = userRepository.findByEmail(SEED_USER2_EMAIL).orElseThrow();

        // Create expired token (expired 1 day ago)
        String rawToken = UUID.randomUUID().toString();
        String hashedToken = AuthUtils.hashToken(rawToken);

        RefreshToken expiredToken = RefreshToken.builder()
                .user(user)
                .token(hashedToken)
                .expiryDate(Instant.now().minus(1, ChronoUnit.DAYS))
                .build();
        refreshTokenRepository.save(expiredToken);

        // Use expired token
        RefreshTokenRequest refreshReq = new RefreshTokenRequest();
        refreshReq.setRefreshToken(rawToken);

        given()
                .contentType(ContentType.JSON)
                .body(refreshReq)
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(401);

        // Check that expired token is deleted from db
        assertThat(refreshTokenRepository.findByToken(hashedToken)).isEmpty();
    }
}