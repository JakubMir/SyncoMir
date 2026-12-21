package com.mir.homesync.events.shopitem;

import com.mir.homesync.domain.shopitem.dto.ShopItemResponse;
import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class ShopItemsBulkCreatedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final List<ShopItemResponse> shopItems;

    public ShopItemsBulkCreatedEvent(Object source, UUID workspaceId, List<ShopItemResponse> shopItems) {
        super(source);
        this.workspaceId = workspaceId;
        this.shopItems = shopItems;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "SHOP_ITEMS_BULK_CREATED";
    }

    @Override
    public Object getPayload() {
        return shopItems;
    }
}
