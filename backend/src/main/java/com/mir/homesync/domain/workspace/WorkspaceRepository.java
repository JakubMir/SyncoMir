package com.mir.homesync.domain.workspace;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorkspaceRepository extends JpaRepository<Workspace, UUID> {
    // Eagerly fetch owner and members so WorkspaceSummaryResponse can expose ownerId & memberCount with open-in-view=false
    @EntityGraph(attributePaths = {"owner", "members"})
    List<Workspace> findAllByMembers_IdOrderByCreatedAtDesc(UUID userId);

    boolean existsByOwnerId(UUID ownerId);

    @Query("SELECT COUNT(w) > 0 FROM Workspace w JOIN w.members m WHERE w.id = :workspaceId AND m.id = :userId")
    boolean existsByIdAndMemberId(UUID workspaceId, UUID userId);

    // Get Workspace with members - avoid N+1 problem
    @Query("SELECT w FROM Workspace w LEFT JOIN FETCH w.members WHERE w.id = :id")
    Optional<Workspace> findByIdWithMembers(UUID id);

    // Avoid '1+1' problem
    @EntityGraph(attributePaths = {"members"})
    @Query("SELECT w FROM Workspace w JOIN w.members m WHERE w.id = :workspaceId AND m.id = :userId")
    Optional<Workspace> findByIdAndMemberId( UUID workspaceId, UUID userId);

    // Bulk delete - avoid N+1 problem; flush & clear persistence context so managed Workspace.members don't hold stale User refs
    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query(value = "DELETE FROM workspace_members WHERE user_id = :userId", nativeQuery = true)
    void removeUserFromAllWorkspaces(UUID userId);

    @Modifying
    @Query(value = "DELETE FROM workspace_members WHERE workspace_id = :workspaceId", nativeQuery = true)
    void removeAllMembersFromWorkspace(UUID workspaceId);
}
