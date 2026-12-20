package com.mir.homesync.domain.workspace;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface WorkspaceInviteRepository extends JpaRepository<WorkspaceInvite, UUID> {
    Optional<WorkspaceInvite> findByToken(String token);

    @Modifying
    @Transactional
    @Query("DELETE FROM WorkspaceInvite w WHERE w.expiresAt < :now")
    int deleteAllExpiredSince(Instant now);
}