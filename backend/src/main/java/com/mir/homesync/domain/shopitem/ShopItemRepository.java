package com.mir.homesync.domain.shopitem;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ShopItemRepository extends JpaRepository<ShopItem, UUID> {

    Optional<ShopItem> findByIdAndWorkspaceId(UUID id, UUID workspaceId);

    @Query("SELECT s FROM ShopItem s WHERE s.workspace.id = :workspaceId ORDER BY s.isBought ASC, s.position ASC, s.createdAt DESC")
    List<ShopItem> findAllByWorkspaceIdSorted(UUID workspaceId);

    @Query("SELECT MAX(s.position) FROM ShopItem s WHERE s.workspace.id = :workspaceId")
    Double findMaxPositionByWorkspaceId(UUID workspaceId);

    @Modifying
    @Query("DELETE FROM ShopItem s WHERE s.workspace.id = :workspaceId AND s.id IN :itemIds")
    void deleteAllByWorkspaceIdAndIdIn(UUID workspaceId, List<UUID> itemIds);

    @Modifying
    @Query("DELETE FROM ShopItem s WHERE s.workspace.id = :workspaceId")
    void deleteAllByWorkspaceId(UUID workspaceId);

    @Modifying
    @Query("UPDATE ShopItem s SET s.isBought = :isBought WHERE s.workspace.id = :workspaceId AND s.isBought != :isBought")
    int updateAllBoughtStatus(UUID workspaceId, boolean isBought);
}