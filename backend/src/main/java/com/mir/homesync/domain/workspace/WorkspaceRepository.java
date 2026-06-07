package com.mir.homesync.domain.workspace;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface WorkspaceRepository extends JpaRepository<Workspace, UUID> {
    List<Workspace> findAllByMembers_IdOrderByCreatedAtDesc(UUID userId);

    boolean existsByOwnerId(UUID ownerId);
}
