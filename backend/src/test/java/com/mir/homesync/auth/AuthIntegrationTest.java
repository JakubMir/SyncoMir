package com.mir.homesync.auth;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceInvite;
import com.mir.homesync.domain.workspace.WorkspaceInviteRepository;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.utils.helpers.AuthUtils;
import io.restassured.http.ContentType;
import io.restassured.response.Response;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.mockito.Captor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.jdbc.Sql;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.UUID;

import static com.mir.homesync.utils.TestConstants.*;
import static io.restassured.RestAssured.given;
import static org.assertj.core.api.AssertionsForClassTypes.assertThat;
import static org.hamcrest.Matchers.*;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class AuthIntegrationTest extends BaseIntegrationTest {

    @MockitoBean
    private OAuthUserInfoProvider oauthUserInfoProvider;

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
    void shouldRegisterAndThenLoginWithHttpOnlyRefreshCookie() {
        RegisterRequest regRequest = new RegisterRequest("test@mail.com", "Test User", TEST_PASSWORD);

        // Register
        given()
                .contentType(ContentType.JSON)
                .body(regRequest)
                .when()
                .post("/auth/register")
                .then()
                .statusCode(201)
                .header(HttpHeaders.SET_COOKIE, allOf(
                        containsString(RefreshCookieService.COOKIE_NAME + "="),
                        containsString("HttpOnly"),
                        containsString("SameSite=Lax")
                ))
                .body("data.refreshToken", nullValue());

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
                .body("data.email", is("test@mail.com"))
                .body("data.refreshToken", nullValue())
                .header(HttpHeaders.SET_COOKIE, allOf(
                        containsString(RefreshCookieService.COOKIE_NAME + "="),
                        containsString("HttpOnly"),
                        containsString("SameSite=Lax")
                ));
    }

    @Test
    void shouldRegisterUserAndProcessInviteToken() {
        Workspace workspace = workspaceRepository.findById(SEED_WS1_UUID).orElseThrow();

        // Create invite for new mail
        String newEmail = "invited.member@test.com";
        String rawToken = UUID.randomUUID().toString();

        String hashedInviteToken = AuthUtils.hashToken(rawToken);
        WorkspaceInvite invite = WorkspaceInvite.builder()
                .workspace(workspace)
                .email(newEmail)
                .token(hashedInviteToken)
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
        assertThat(inviteRepository.findByToken(hashedInviteToken)).isEmpty();

        // Verify that user was added to the Workspace1
        // Use method with JOIN FETCH to avoid lazy init exception crash
        Workspace updatedWorkspace = workspaceRepository.findByIdWithMembers(SEED_WS1_UUID).orElseThrow();

        boolean isMember = updatedWorkspace.getMembers().stream()
                .anyMatch(member -> member.getEmail().equals(newEmail));
        assertThat(isMember).isTrue();
    }

    @Test
    void shouldLogoutDeleteTokenFromDbAndClearCookie() {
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
                .cookie(RefreshCookieService.COOKIE_NAME);

        String hashedTokenForDb = AuthUtils.hashToken(refreshToken);
        assertThat(refreshTokenRepository.findByToken(hashedTokenForDb)).isPresent();

        given()
                .header(RefreshCookieService.CSRF_HEADER_NAME, "XMLHttpRequest")
                .cookie(RefreshCookieService.COOKIE_NAME, refreshToken)
                .when()
                .post("/auth/logout")
                .then()
                .statusCode(204)
                .header(HttpHeaders.SET_COOKIE, containsString("Max-Age=0"));

        assertThat(refreshTokenRepository.findByToken(hashedTokenForDb)).isEmpty();
    }

    @Test
    void shouldLoginWithGoogleAndCreateNewUser() {
        when(oauthUserInfoProvider.verifyAndFetchUser("super-secret-token-from-frontend"))
                .thenReturn(new OAuthUserInfoProvider.OAuthUserInfo(TEST_GOOGLE_ACC_EMAIL, TEST_GOOGLE_ACC_NAME));

        GoogleLoginRequest request = new GoogleLoginRequest("super-secret-token-from-frontend");

        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/auth/google")
                .then()
                .statusCode(200)
                .body("data.email", is(TEST_GOOGLE_ACC_EMAIL))
                .body("data.name", is(TEST_GOOGLE_ACC_NAME))
                .body("data.accessToken", notNullValue())
                .body("data.refreshToken", nullValue())
                .header(HttpHeaders.SET_COOKIE, allOf(
                        containsString(RefreshCookieService.COOKIE_NAME + "="),
                        containsString("HttpOnly")
                ));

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

        // Catch emails before leaving app (welcome email from register + password reset email, both async after commit)
        verify(mailSender, org.mockito.Mockito.timeout(5000).times(2)).send(messageCaptor.capture());
        SimpleMailMessage sentEmail = messageCaptor.getAllValues().stream()
                .filter(msg -> msg.getText() != null && msg.getText().contains("token="))
                .findFirst()
                .orElseThrow();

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
    void shouldRefreshTokenAndRotateCookie() {
        LoginRequest loginRequest = new LoginRequest(SEED_USER1_EMAIL, TEST_PASSWORD, false);

        String originalRefreshToken = given()
                .contentType(ContentType.JSON)
                .body(loginRequest)
                .when()
                .post("/auth/login")
                .then()
                .statusCode(200)
                .extract()
                .cookie(RefreshCookieService.COOKIE_NAME);

        String hashedOldToken = AuthUtils.hashToken(originalRefreshToken);
        assertThat(refreshTokenRepository.findByToken(hashedOldToken)).isPresent();

        Response refreshResponse = given()
                .header(RefreshCookieService.CSRF_HEADER_NAME, "XMLHttpRequest")
                .cookie(RefreshCookieService.COOKIE_NAME, originalRefreshToken)
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(200)
                .body("data.accessToken", notNullValue())
                .body("data.refreshToken", nullValue())
                .extract()
                .response();

        String newRefreshToken = refreshResponse.getCookie(RefreshCookieService.COOKIE_NAME);
        assertThat(newRefreshToken).isNotNull();
        assertThat(newRefreshToken).isNotEqualTo(originalRefreshToken);

        // Verify token rotation in db: old token deleted, new token saved
        assertThat(refreshTokenRepository.findByToken(hashedOldToken)).isEmpty();
        assertThat(refreshTokenRepository.findByToken(AuthUtils.hashToken(newRefreshToken))).isPresent();
    }

    @Test
    void shouldRejectRefreshAndLogoutWithoutCsrfHeader() {
        given()
                .cookie(RefreshCookieService.COOKIE_NAME, "any-token")
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(403);

        given()
                .cookie(RefreshCookieService.COOKIE_NAME, "any-token")
                .when()
                .post("/auth/logout")
                .then()
                .statusCode(403);
    }

    @Test
    void shouldFailRefreshWithInvalidOrMissingCookieAndClearCookie() {
        given()
                .header(RefreshCookieService.CSRF_HEADER_NAME, "XMLHttpRequest")
                .cookie(RefreshCookieService.COOKIE_NAME, "fake-or-manipulated-token-12345")
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(401)
                .header(HttpHeaders.SET_COOKIE, containsString("Max-Age=0"));

        given()
                .header(RefreshCookieService.CSRF_HEADER_NAME, "XMLHttpRequest")
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(401);
    }

    @Test
    void shouldFailRefreshAndCleanupExpiredToken() {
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

        given()
                .header(RefreshCookieService.CSRF_HEADER_NAME, "XMLHttpRequest")
                .cookie(RefreshCookieService.COOKIE_NAME, rawToken)
                .when()
                .post("/auth/refresh")
                .then()
                .statusCode(401)
                .header(HttpHeaders.SET_COOKIE, containsString("Max-Age=0"));

        // Check that expired token is deleted from db
        assertThat(refreshTokenRepository.findByToken(hashedToken)).isEmpty();
    }
}
