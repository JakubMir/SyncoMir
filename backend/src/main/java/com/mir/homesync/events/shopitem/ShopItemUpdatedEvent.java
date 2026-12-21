package com.mir.homesync.events.shopitem;

import com.mir.homesync.domain.shopitem.dto.ShopItemResponse;
import com.mir.homesync.events.ActionType;
import com.mir.homesync.events.WorkspaceSseEvent;
import lombok.Getter;
import org.springframework.context.ApplicationEvent;

import java.util.List;
import java.util.UUID;

@Getter
public class ShopItemUpdatedEvent extends ApplicationEvent implements WorkspaceSseEvent {
    private final UUID workspaceId;
    private final ShopItemResponse item;
    private final ActionType actionType;

    public ShopItemUpdatedEvent(Object source, UUID workspaceId, ShopItemResponse item, ActionType actionType) {
        super(source);
        this.workspaceId = workspaceId;
        this.item = item;
        this.actionType = actionType;
    }

    @Override
    public List<UUID> getTargetWorkspaceIds() {
        return List.of(workspaceId);
    }

    @Override
    public String getEventType() {
        return "SHOP_ITEM_" + actionType.name();
    }

    @Override
    public Object getPayload() {
        return item;
    }
}
