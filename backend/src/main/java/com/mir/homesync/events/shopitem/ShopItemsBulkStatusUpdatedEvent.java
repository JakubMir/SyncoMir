package com.mir.homesync.events.shopitem;

import lombok.Getter;
import org.springframework.context.ApplicationEvent;
import java.util.UUID;

@Getter
public class ShopItemsBulkStatusUpdatedEvent extends ApplicationEvent {
    private final UUID workspaceId;
    private final boolean isBought;

    public ShopItemsBulkStatusUpdatedEvent(Object source, UUID workspaceId, boolean isBought) {
        super(source);
        this.workspaceId = workspaceId;
        this.isBought = isBought;
    }
}