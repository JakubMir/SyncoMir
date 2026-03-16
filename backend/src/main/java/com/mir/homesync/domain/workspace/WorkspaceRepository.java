package com.mir.homesync.domain.workspace;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface WorkspaceRepository extends JpaRepository<Workspace, UUID> {
    Iterable<Workspace> findByName(String name);
}
