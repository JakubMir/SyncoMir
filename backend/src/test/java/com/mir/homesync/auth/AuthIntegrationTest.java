package com.mir.homesync.auth;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.user.UserRepository;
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

import java.util.HashMap;
import java.util.Map;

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
        // 1. Registrace uživatele
        RegisterRequest regRequest = new RegisterRequest("reset.test@mail.com", "Reset Tester", TEST_PASSWORD);
        given()
                .contentType(ContentType.JSON)
                .body(regRequest)
                .post("/auth/register");

        // 2. Požádáme o reset hesla (odeslání mailu)
        ForgotPasswordRequest forgotRequest = new ForgotPasswordRequest();
        forgotRequest.setEmail("reset.test@mail.com");

        given()
                .contentType(ContentType.JSON)
                .body(forgotRequest)
                .when()
                .post("/auth/forgot-password")
                .then()
                .statusCode(204);

        // 3. Zachytíme odeslaný e-mail dřív, než opustí aplikaci
        verify(mailSender).send(messageCaptor.capture());
        SimpleMailMessage sentEmail = messageCaptor.getValue();

        // 4. Přečteme si e-mail a "vyřízneme" z něj ten čistý token
        String emailText = sentEmail.getText();
        // Rozdělí text podle "token=" a vezme tu část za tím, čímž získáme přesné UUID
        String plainToken = emailText.split("token=")[1].split("\n")[0].trim();

        // 5. Pošleme na API nové heslo spolu s tímto chyceným tokenem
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

        // 6. Finální zkouška - Zkusíme se přihlásit novým heslem (musí to projít na 200 OK!)
        LoginRequest loginRequest = new LoginRequest("reset.test@mail.com", "NoveHeslo123", false);
        given()
                .contentType(ContentType.JSON)
                .body(loginRequest)
                .when()
                .post("/auth/login")
                .then()
                .statusCode(200);
    }
}