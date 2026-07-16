package com.mir.homesync.events.shopitem;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class ShopItemBulkDeletedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final List<UUID> shopItemIds;

    public ShopItemBulkDeletedEvent(Object source, UUID workspaceId, List<UUID> shopItemIds) {
        super(source);
        this.workspaceId = workspaceId;
        this.shopItemIds = shopItemIds;
    }
}