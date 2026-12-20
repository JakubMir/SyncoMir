package com.mir.homesync.domain.shopitem;

import com.mir.homesync.BaseIntegrationTest;
import com.mir.homesync.domain.shopitem.dto.ShopItemPositionRequest;
import com.mir.homesync.domain.shopitem.dto.ShopItemRequest;
import io.restassured.http.ContentType;
import org.junit.jupiter.api.Test;
import org.springframework.test.context.jdbc.Sql;

import java.util.List;
import java.util.UUID;

import static com.mir.homesync.utils.TestConstants.*;
import static org.hamcrest.Matchers.*;

@Sql("/test-data/cleanup.sql")
@Sql("/test-data/base-data.sql")
public class ShopItemIntegrationTest extends BaseIntegrationTest {

    private String createShopItemHelper(String title) {
        ShopItemRequest request = new ShopItemRequest(title, "Test Description", false, null);
        return givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/shop-items/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201)
                .extract()
                .path("data.id");
    }

    @Test
    void shouldCreateNewShopItem() {
        ShopItemRequest request = new ShopItemRequest("Coffee", "2x box", false, null);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .post("/shop-items/" + SEED_WS1_ID + "/create")
                .then()
                .statusCode(201)
                .body("data.id", notNullValue())
                .body("data.title", is("Coffee"))
                .body("data.description", is("2x box"))
                .body("data.isBought", is(false))
                .body("data.position", notNullValue());
    }

    @Test
    void shouldGetWorkspaceShopItems() {
        createShopItemHelper("Apples");
        createShopItemHelper("Bananas");

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/shop-items/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data", hasSize(greaterThanOrEqualTo(2)))
                .body("data.title", hasItems("Apples", "Bananas"));
    }

    @Test
    void shouldUpdateShopItemPosition() {
        String itemId = createShopItemHelper("Bread");

        // Simulate Drag & Drop - send new position
        ShopItemPositionRequest request = new ShopItemPositionRequest(15230.5);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(request)
                .when()
                .patch("/shop-items/" + SEED_WS1_ID + "/" + itemId + "/position")
                .then()
                .statusCode(200)
                .body("data.position", is(15230.5f));
    }

    @Test
    void shouldUpdateShopItemDetails() {
        String itemId = createShopItemHelper("Water");

        ShopItemRequest updateRequest = new ShopItemRequest("Water", "6x 1.5L", true, null);

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(updateRequest)
                .when()
                .patch("/shop-items/" + SEED_WS1_ID + "/" + itemId)
                .then()
                .statusCode(200)
                .body("data.title", is("Water"))
                .body("data.description", is("6x 1.5L"))
                .body("data.isBought", is(true));
    }

    @Test
    void shouldDeleteSingleShopItem() {
        String itemId = createShopItemHelper("Delete me");

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/shop-items/" + SEED_WS1_ID + "/" + itemId)
                .then()
                .statusCode(204);

        // Verify item doesn't exist
        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(new ShopItemPositionRequest(10.0))
                .when()
                .patch("/shop-items/" + SEED_WS1_ID + "/" + itemId + "/position")
                .then()
                .statusCode(404);
    }

    @Test
    void shouldBulkDeleteShopItems() {
        String itemId1 = createShopItemHelper("Bulk 1");
        String itemId2 = createShopItemHelper("Bulk 2");

        List<UUID> itemIds = List.of(UUID.fromString(itemId1), UUID.fromString(itemId2));

        givenAuth(SEED_USER1_EMAIL)
                .contentType(ContentType.JSON)
                .body(itemIds)
                .when()
                .delete("/shop-items/" + SEED_WS1_ID + "/bulk")
                .then()
                .statusCode(204);

        // Try to edit deleted item - should return 404 Not Found
        givenAuth(SEED_USER1_EMAIL)
                .when()
                .delete("/shop-items/" + SEED_WS1_ID + "/" + itemId1)
                .then()
                .statusCode(404);
    }

    @Test
    void shouldReturn403WhenAccessingForeignWorkspaceItems() {
        // Dexter has no access to workspace SEED_USER1
        String foreignEmail = "newuser@mail.com";

        givenAuth(foreignEmail)
                .when()
                .get("/shop-items/" + SEED_WS1_ID)
                .then()
                .statusCode(403);
    }

    @Test
    void shouldMarkAllShopItemsAsBought() {
        createShopItemHelper("Milk");
        createShopItemHelper("Bread");

        givenAuth(SEED_USER1_EMAIL)
                .queryParam("isBought", true)
                .when()
                .patch("/shop-items/" + SEED_WS1_ID + "/complete-all")
                .then()
                .statusCode(204);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/shop-items/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data.isBought", everyItem(is(true)));
    }

    @Test
    void shouldReturn403WhenMarkingAllShopItemsInForeignWorkspace() {
        givenAuth(SEED_NON_MEMBER_EMAIL)
                .queryParam("isBought", true)
                .when()
                .patch("/shop-items/" + SEED_WS1_ID + "/complete-all")
                .then()
                .statusCode(403);
    }

    @Test
    void shouldReturn404WhenDeletingItemFromAnotherWorkspace() {
        String victimItemId = createShopItemHelper("Victim Secret Item");

        String attackerWsId = givenAuth(SEED_NON_MEMBER_EMAIL)
                .contentType(ContentType.JSON)
                .body(new com.mir.homesync.domain.workspace.dto.WorkspaceRequest("Attacker WS", null, null))
                .when()
                .post("/workspaces/create")
                .then()
                .statusCode(201)
                .extract()
                .path("data.id");

        givenAuth(SEED_NON_MEMBER_EMAIL)
                .when()
                .delete("/shop-items/" + attackerWsId + "/" + victimItemId)
                .then()
                .statusCode(404);

        givenAuth(SEED_USER1_EMAIL)
                .when()
                .get("/shop-items/" + SEED_WS1_ID)
                .then()
                .statusCode(200)
                .body("data.title", hasItem("Victim Secret Item"));
    }
}