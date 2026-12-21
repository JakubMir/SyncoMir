package com.mir.homesync.auth;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.auth.dto.ForgotPasswordRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpHeaders;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import static io.restassured.RestAssured.given;
import static org.hamcrest.Matchers.*;

@TestPropertySource(properties = {
        "homesync.rate-limit.enabled=true",
        "homesync.rate-limit.sensitive-requests-per-minute=3",
        "homesync.rate-limit.auth-requests-per-minute=5"
})
class AuthRateLimitIntegrationTest extends BaseIntegrationTest {

    @Autowired
    private RateLimitService rateLimitService;

    @MockitoBean
    private JavaMailSender mailSender;

    @BeforeEach
    void resetBuckets() {
        rateLimitService.clear();
    }

    @Test
    void shouldReturn429WithRetryAfterWhenSensitiveAuthLimitExceeded() {
        ForgotPasswordRequest request = new ForgotPasswordRequest();
        request.setEmail("nobody@example.com");

        for (int remaining = 2; remaining >= 0; remaining--) {
            given()
                    .contentType(ContentType.JSON)
                    .body(request)
                    .when()
                    .post("/auth/forgot-password")
                    .then()
                    .statusCode(204)
                    .header("X-Rate-Limit-Remaining", is(String.valueOf(remaining)));
        }

        // 4th request exceeds 3/min sensitive limit and must be rejected with 429 + Retry-After
        given()
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/auth/forgot-password")
                .then()
                .statusCode(429)
                .header(HttpHeaders.RETRY_AFTER, notNullValue())
                .body("status", is(429))
                .body("error", is("Too Many Requests"));
    }

    @Test
    void shouldExposeActuatorHealthWithoutAuthAndWithoutInternalDetails() {
        given()
                .when()
                .get("/actuator/health")
                .then()
                .statusCode(200)
                .body("status", is("UP"))
                .body("components", nullValue());
    }
}
