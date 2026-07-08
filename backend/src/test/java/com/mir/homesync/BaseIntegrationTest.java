package com.mir.homesync;

import com.mir.homesync.auth.dto.LoginRequest;
import io.restassured.RestAssured;
import io.restassured.specification.RequestSpecification;
import org.junit.jupiter.api.BeforeEach;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.containers.PostgreSQLContainer;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Stream;

import static com.mir.homesync.utils.TestConstants.TEST_PASSWORD;
import static io.restassured.RestAssured.given;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT)
@ActiveProfiles("test")
public class BaseIntegrationTest {
    @ServiceConnection
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:16-alpine");

    private final static String BASE_URI = "http://localhost";

    @LocalServerPort
    private int port;

    @BeforeEach
    public void setupRestAssured() {
        RestAssured.baseURI = BASE_URI;
        RestAssured.port = port;
    }

    // Cache auth tokens - no need to run extra login requests in tests
    private static final Map<String, String> tokenCache = new ConcurrentHashMap<>();

    protected String getAccessToken(String email) {
        return tokenCache.computeIfAbsent(email, e -> given()
                .contentType("application/json")
                .body(new LoginRequest(e, TEST_PASSWORD, false))
                .when()
                .post("/auth/login")
                .then()
                .extract()
                .path("data.accessToken"));
    }

    protected RequestSpecification givenAuth(String email) {
        return given()
                .header("Authorization", "Bearer " + getAccessToken(email))
                .contentType(io.restassured.http.ContentType.JSON);
    }

    protected void clearTokenCache() {
        tokenCache.clear();
    }

    protected Stream<String> connectToSse(String email, String path) throws Exception {
        String token = getAccessToken(email);

        HttpClient client = HttpClient.newHttpClient();
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create(BASE_URI + ":" + port + path))
                .header("Authorization", "Bearer " + token)
                .header("Accept", MediaType.TEXT_EVENT_STREAM_VALUE)
                .GET()
                .build();

        // Read as stream of lines - won't block thread
        return client.send(request, HttpResponse.BodyHandlers.ofLines()).body();
    }

    static {
        postgres.start();
    }
}
