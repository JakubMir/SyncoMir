package com.mir.homesync.domain.group;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorkspaceGroupRepository extends JpaRepository<WorkspaceGroup, UUID> {

    @EntityGraph(attributePaths = {"owner", "workspaces", "workspaces.owner", "workspaces.members"})
    @Query("""
            SELECT DISTINCT g FROM WorkspaceGroup g
            WHERE g.owner.id = :userId
               OR (g.shared = true AND (
                    SELECT COUNT(w) FROM WorkspaceGroup g2
                    JOIN g2.workspaces w
                    JOIN w.members m
                    WHERE g2.id = g.id AND m.id = :userId
               ) >= 2)
            ORDER BY g.createdAt DESC
            """)
    List<WorkspaceGroup> findVisibleForUser(@Param("userId") UUID userId);

    @EntityGraph(attributePaths = {"owner", "workspaces", "workspaces.owner", "workspaces.members"})
    @Query("SELECT g FROM WorkspaceGroup g WHERE g.id = :groupId")
    Optional<WorkspaceGroup> findByIdWithWorkspaces(@Param("groupId") UUID groupId);

    long countByOwner_Id(UUID ownerId);

    @EntityGraph(attributePaths = {"owner", "workspaces", "workspaces.members"})
    List<WorkspaceGroup> findAllByOwner_IdAndSharedTrue(UUID ownerId);

    @EntityGraph(attributePaths = {"owner", "workspaces", "workspaces.members"})
    @Query("SELECT DISTINCT g FROM WorkspaceGroup g JOIN g.workspaces w WHERE w.id = :workspaceId")
    List<WorkspaceGroup> findAllByWorkspaceId(@Param("workspaceId") UUID workspaceId);

    @EntityGraph(attributePaths = {"owner", "workspaces", "workspaces.members"})
    @Query("SELECT DISTINCT g FROM WorkspaceGroup g JOIN g.workspaces w WHERE g.owner.id IN :ownerIds AND w.id = :workspaceId")
    List<WorkspaceGroup> findAllByOwnerIdsAndWorkspaceId(
            @Param("ownerIds") Collection<UUID> ownerIds,
            @Param("workspaceId") UUID workspaceId
    );

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(
            value = """
                    DELETE FROM workspace_group_workspaces
                    WHERE workspace_id = :workspaceId
                      AND group_id IN (SELECT id FROM workspace_groups WHERE owner_id IN (:ownerIds))
                    """,
            nativeQuery = true
    )
    void removeWorkspaceFromGroupsOwnedByUsers(
            @Param("workspaceId") UUID workspaceId,
            @Param("ownerIds") Collection<UUID> ownerIds
    );
}
