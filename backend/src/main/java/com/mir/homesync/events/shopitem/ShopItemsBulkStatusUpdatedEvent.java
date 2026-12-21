package com.mir.homesync.events.shopitem;

import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@Getter
public class ShopItemsBulkStatusUpdatedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final boolean isBought;

    public ShopItemsBulkStatusUpdatedEvent(Object source, UUID workspaceId, boolean isBought) {
        super(source);
        this.workspaceId = workspaceId;
        this.isBought = isBought;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "SHOP_ITEMS_STATUS_UPDATED";
    }

    @Override
    public Object getPayload() {
        return Map.of("isBought", isBought);
    }
}
