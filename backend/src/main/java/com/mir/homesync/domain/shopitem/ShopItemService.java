package com.mir.homesync.domain.shopitem;

import com.mir.homesync.domain.shopitem.dto.ShopItemRequest;
import com.mir.homesync.domain.shopitem.dto.ShopItemResponse;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.events.ActionType;
import com.mir.homesync.events.shopitem.ShopItemBulkDeletedEvent;
import com.mir.homesync.events.shopitem.ShopItemUpdatedEvent;
import com.mir.homesync.events.shopitem.ShopItemsBulkCreatedEvent;
import com.mir.homesync.events.shopitem.ShopItemsBulkStatusUpdatedEvent;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Service
public class ShopItemService {
    public static final double POSITION_GAP = 65536.0;
    private final ShopItemRepository shopItemRepository;
    private final WorkspaceRepository workspaceRepository;
    private final ApplicationEventPublisher eventPublisher;

    public ShopItemService(ShopItemRepository shopItemRepository, WorkspaceRepository workspaceRepository, ApplicationEventPublisher eventPublisher) {
        this.shopItemRepository = shopItemRepository;
        this.workspaceRepository = workspaceRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public ShopItem createItem(UUID workspaceId, ShopItemRequest request, UUID currentUserId) {
        Workspace workspace = workspaceRepository.findByIdAndMemberId(workspaceId, currentUserId).orElseThrow(ForbiddenException::new);

        Double position = request.getPosition();
        if (position == null) {
            Double maxPos = shopItemRepository.findMaxPositionByWorkspaceId(workspaceId);
            position = (maxPos != null ? maxPos : 0.0) + POSITION_GAP;
        }

        ShopItem item = new ShopItem(request.getTitle(), workspace, position);
        item.setDescription(request.getDescription());
        item.setBought(request.isBought());

        item = shopItemRepository.saveAndFlush(item);
        eventPublisher.publishEvent(new ShopItemUpdatedEvent(this, workspaceId, new ShopItemResponse(item), ActionType.CREATED));
        return item;
    }

    @Transactional
    public List<ShopItem> createItemsBulk(UUID workspaceId, List<ShopItemRequest> requests, UUID currentUserId) {
        Workspace workspace = workspaceRepository.findByIdAndMemberId(workspaceId, currentUserId).orElseThrow(ForbiddenException::new);

        Double maxPos = shopItemRepository.findMaxPositionByWorkspaceId(workspaceId);
        double currentPos = (maxPos != null ? maxPos : 0.0);

        List<ShopItem> itemsToSave = new ArrayList<>();
        for (ShopItemRequest req : requests) {
            currentPos += POSITION_GAP;
            ShopItem item = new ShopItem(req.getTitle(), workspace, currentPos);
            item.setDescription(req.getDescription());
            item.setBought(req.isBought());
            itemsToSave.add(item);
        }

        List<ShopItem> savedItems = shopItemRepository.saveAllAndFlush(itemsToSave);

        List<ShopItemResponse> responses = savedItems.stream().map(ShopItemResponse::new).toList();
        eventPublisher.publishEvent(new ShopItemsBulkCreatedEvent(this, workspaceId, responses));

        return savedItems;
    }

    @Transactional(readOnly = true)
    public List<ShopItem> getWorkspaceItems(UUID workspaceId, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }
        return shopItemRepository.findAllByWorkspaceIdSorted(workspaceId);
    }

    @Transactional
    public ShopItem updateItem(UUID workspaceId, UUID itemId, ShopItemRequest request, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) throw new ForbiddenException();

        ShopItem item = shopItemRepository.findById(itemId).orElseThrow(NotFoundException::new);
        if (!item.getWorkspace().getId().equals(workspaceId)) throw new NotFoundException();

        item.setTitle(request.getTitle());
        item.setDescription(request.getDescription());
        item.setBought(request.isBought());
        if (request.getPosition() != null) {
            item.setPosition(request.getPosition());
        }

        eventPublisher.publishEvent(new ShopItemUpdatedEvent(this, workspaceId, new ShopItemResponse(item), ActionType.UPDATED));
        return item;
    }

    @Transactional
    public ShopItem updatePosition(UUID workspaceId, UUID itemId, Double newPosition, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) throw new ForbiddenException();

        ShopItem item = shopItemRepository.findById(itemId).orElseThrow(NotFoundException::new);
        if (!item.getWorkspace().getId().equals(workspaceId)) throw new NotFoundException();

        item.setPosition(newPosition);
        eventPublisher.publishEvent(new ShopItemUpdatedEvent(this, workspaceId, new ShopItemResponse(item), ActionType.UPDATED));
        return item;
    }

    @Transactional
    public void markAllAsBought(UUID workspaceId, boolean isBought, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }
        int affectedRows = shopItemRepository.updateAllBoughtStatus(workspaceId, isBought);
        if (affectedRows > 0) {
            eventPublisher.publishEvent(new ShopItemsBulkStatusUpdatedEvent(this, workspaceId, isBought));
        }
    }

    @Transactional
    public void deleteItem(UUID workspaceId, UUID itemId, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) throw new ForbiddenException();
        ShopItem item = shopItemRepository.findById(itemId).orElseThrow(NotFoundException::new);

        eventPublisher.publishEvent(new ShopItemUpdatedEvent(this, workspaceId, new ShopItemResponse(item), ActionType.DELETED));
        shopItemRepository.delete(item);
    }

    @Transactional
    public void deleteItemsBulk(UUID workspaceId, List<UUID> itemIds, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) throw new ForbiddenException();

        if (itemIds == null || itemIds.isEmpty()) {
            return;
        }

        eventPublisher.publishEvent(new ShopItemBulkDeletedEvent(this, workspaceId, itemIds));

        shopItemRepository.deleteAllByWorkspaceIdAndIdIn(workspaceId, itemIds);
    }
}
