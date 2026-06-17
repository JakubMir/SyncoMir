package com.mir.homesync.domain.workspace;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface WorkspaceRepository extends JpaRepository<Workspace, UUID> {
    List<Workspace> findAllByMembers_IdOrderByCreatedAtDesc(UUID userId);

    boolean existsByOwnerId(UUID ownerId);

    // Get Workspace with members - avoid N+1 problem
    @Query("SELECT w FROM Workspace w LEFT JOIN FETCH w.members WHERE w.id = :id")
    Optional<Workspace> findByIdWithMembers(UUID id);

    // Avoid '1+1' problem
    @Query("SELECT w FROM Workspace w JOIN w.members m WHERE w.id = :workspaceId AND m.id = :userId")
    Optional<Workspace> findByIdAndMemberId(UUID workspaceId, UUID userId);

    // Bulk delete - avoid N+1 problem
    @Modifying
    @Query(value = "DELETE FROM workspace_members WHERE user_id = :userId", nativeQuery = true)
    void removeUserFromAllWorkspaces(UUID userId);
}
