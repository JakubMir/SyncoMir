package com.mir.homesync.domain.shopitem;

import com.mir.homesync.domain.shopitem.dto.ShopItemPositionRequest;
import com.mir.homesync.domain.shopitem.dto.ShopItemRequest;
import com.mir.homesync.domain.shopitem.dto.ShopItemResponse;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.utils.response.ArrayResponse;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("shop-items")
@Validated
public class ShopItemController {

    private final ShopItemService shopItemService;

    public ShopItemController(ShopItemService shopItemService) {
        this.shopItemService = shopItemService;
    }

    @GetMapping(value = "/{workspaceId}", produces = "application/json")
    public ArrayResponse<ShopItemResponse> getItems(
            @PathVariable UUID workspaceId,
            @AuthenticationPrincipal User currentUser) {
        return ArrayResponse.of(shopItemService.getWorkspaceItems(workspaceId, currentUser.getId()), ShopItemResponse::new);
    }

    @PostMapping(value = "/{workspaceId}/create", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectResponse<ShopItemResponse> createItem(
            @PathVariable UUID workspaceId,
            @RequestBody @Valid ShopItemRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ObjectResponse.of(shopItemService.createItem(workspaceId, request, currentUser.getId()), ShopItemResponse::new);
    }

    @PatchMapping(value = "/{workspaceId}/{itemId}", produces = "application/json")
    public ObjectResponse<ShopItemResponse> updateItem(
            @PathVariable UUID workspaceId,
            @PathVariable UUID itemId,
            @RequestBody @Valid ShopItemRequest request, @AuthenticationPrincipal User currentUser) {
        return ObjectResponse.of(shopItemService.updateItem(workspaceId, itemId, request, currentUser.getId()), ShopItemResponse::new);
    }

    @PatchMapping(value = "/{workspaceId}/{itemId}/position", produces = "application/json")
    public ObjectResponse<ShopItemResponse> updatePosition(
            @PathVariable UUID workspaceId,
            @PathVariable UUID itemId,
            @RequestBody @Valid ShopItemPositionRequest request,
            @AuthenticationPrincipal User currentUser) {
        return ObjectResponse.of(shopItemService.updatePosition(workspaceId, itemId, request.getPosition(), currentUser.getId()), ShopItemResponse::new);
    }

    @DeleteMapping(value = "/{workspaceId}/{itemId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteItem(
            @PathVariable UUID workspaceId,
            @PathVariable UUID itemId,
            @AuthenticationPrincipal User currentUser) {
        shopItemService.deleteItem(workspaceId, itemId, currentUser.getId());
    }

    @DeleteMapping(value = "/{workspaceId}/bulk")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteItemsBulk(
            @PathVariable UUID workspaceId,
            @RequestBody @NotEmpty @Size(max = 100) List<UUID> itemIds,
            @AuthenticationPrincipal User currentUser) {
        shopItemService.deleteItemsBulk(workspaceId, itemIds, currentUser.getId());
    }

    @PatchMapping(value = "/{workspaceId}/complete-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void completeAllItems(
            @PathVariable UUID workspaceId,
            @RequestParam(defaultValue = "true") boolean isBought,
            @AuthenticationPrincipal User currentUser) {
        shopItemService.markAllAsBought(workspaceId, isBought, currentUser.getId());
    }
}
