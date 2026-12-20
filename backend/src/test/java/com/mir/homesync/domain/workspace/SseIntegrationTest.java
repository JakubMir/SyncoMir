package com.mir.homesync.domain.workspace;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.meal.dto.MealPlanRequest;
import com.mir.homesync.domain.shopitem.dto.ShopItemRequest;
import com.mir.homesync.domain.task.dto.TaskRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateRequest;
import io.restassured.RestAssured;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.concurrent.BlockingQueue;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;
import java.util.stream.Stream;

import static com.mir.homesync.utils.TestConstants.*;
import static org.assertj.core.api.Assertions.assertThat;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class SseIntegrationTest extends BaseIntegrationTest {

    // Keep references to opened clients and streams for immediate cleanup
    private final List<HttpClient> activeClients = new ArrayList<>();
    private final List<CompletableFuture<?>> activeRequests = new ArrayList<>();
    private final List<Stream<String>> activeStreams = new ArrayList<>();

    @AfterEach
    void tearDownSse() {
        // Cancel all async requests and close TCP sockets
        activeRequests.forEach(f -> f.cancel(true));
        activeStreams.forEach(Stream::close);
        activeClients.forEach(HttpClient::close);

        activeRequests.clear();
        activeStreams.clear();
        activeClients.clear();
    }

    private BlockingQueue<String> listenToUserEvents(String email) throws Exception {
        String token = getAccessToken(email);
        BlockingQueue<String> eventQueue = new LinkedBlockingQueue<>();

        HttpClient client = HttpClient.newHttpClient();
        activeClients.add(client);
        HttpRequest request = HttpRequest.newBuilder()
                .uri(URI.create("http://localhost:" + RestAssured.port + "/users/me/events"))
                .header("Authorization", "Bearer " + token)
                .header("Accept", "text/event-stream")
                .GET()
                .build();

        CompletableFuture<Void> future = client.sendAsync(request, HttpResponse.BodyHandlers.ofLines()).thenAccept(response -> {
            Stream<String> lines = response.body();
            activeStreams.add(lines);
            lines.filter(line -> line.startsWith("data:")).forEach(line -> eventQueue.add(line.substring(5).trim()));
        });

        activeRequests.add(future);

        // Verify connection via INIT event
        String initEvent = eventQueue.poll(5, TimeUnit.SECONDS);
        assertThat(initEvent).isNotNull().contains("Connected user");

        return eventQueue;
    }

    @Test
    void shouldBroadcastTaskCreatedEvent() throws Exception {
        BlockingQueue<String> user2Queue = listenToUserEvents(SEED_USER2_EMAIL);

        TaskRequest request = new TaskRequest("Realtime Task", "Test Desc", LocalDate.now(), null, false);
        givenAuth(SEED_USER1_EMAIL).contentType(ContentType.JSON).body(request).when().post("/tasks/" + SEED_WS1_ID + "/create").then().statusCode(201);

        String receivedData = user2Queue.poll(5, TimeUnit.SECONDS);
        assertThat(receivedData).isNotNull();
        assertThat(receivedData).contains("Realtime Task");
        assertThat(receivedData).contains(SEED_WS1_ID);
    }

    @Test
    void shouldBroadcastShopItemCreatedEvent() throws Exception {
        BlockingQueue<String> user2Queue = listenToUserEvents(SEED_USER2_EMAIL);

        ShopItemRequest request = new ShopItemRequest("Organic Milk", "2 cartons", false, null);
        givenAuth(SEED_USER1_EMAIL).contentType(ContentType.JSON).body(request).when().post("/shop-items/" + SEED_WS1_ID + "/create").then().statusCode(201);

        String receivedData = user2Queue.poll(5, TimeUnit.SECONDS);
        assertThat(receivedData).isNotNull();
        assertThat(receivedData).contains("Organic Milk");
    }

    @Test
    void shouldBroadcastMealPlanCreatedEvent() throws Exception {
        BlockingQueue<String> user2Queue = listenToUserEvents(SEED_USER2_EMAIL);

        MealPlanRequest request = new MealPlanRequest(Set.of(LocalDate.now()), null, "Friday Pizza");

        givenAuth(SEED_USER1_EMAIL).contentType(ContentType.JSON).body(request).when().post("/meals/workspaces/" + SEED_WS1_ID).then().statusCode(201);

        String receivedData = user2Queue.poll(5, TimeUnit.SECONDS);
        assertThat(receivedData).isNotNull();
        assertThat(receivedData).contains("Friday Pizza");
    }

    @Test
    void shouldBroadcastWorkspaceUpdatedEvent() throws Exception {
        BlockingQueue<String> user2Queue = listenToUserEvents(SEED_USER2_EMAIL);

        WorkspaceUpdateRequest updateRequest = new WorkspaceUpdateRequest("Sweet Home", "HOUSE", "GREEN");
        givenAuth(SEED_USER1_EMAIL).contentType(ContentType.JSON).body(updateRequest).when().patch("/workspaces/" + SEED_WS1_ID).then().statusCode(200);

        String receivedData = user2Queue.poll(5, TimeUnit.SECONDS);
        assertThat(receivedData).isNotNull();
        assertThat(receivedData).contains("Sweet Home");
    }
}