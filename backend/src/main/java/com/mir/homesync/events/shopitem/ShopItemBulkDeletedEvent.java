package com.mir.homesync.events.shopitem;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class ShopItemBulkDeletedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final List<UUID> shopItemIds;

    public ShopItemBulkDeletedEvent(Object source, UUID workspaceId, List<UUID> shopItemIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.shopItemIds = shopItemIds;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "SHOP_ITEMS_BULK_DELETED";
    }

    @Override
    public Object getPayload() {
        return shopItemIds;
    }
}
