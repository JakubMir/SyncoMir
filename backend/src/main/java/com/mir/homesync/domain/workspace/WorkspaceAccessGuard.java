package com.mir.homesync.domain.workspace;

import com.mir.homesync.utils.exceptions.ForbiddenException;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
public class WorkspaceAccessGuard {
    private final WorkspaceRepository workspaceRepository;

    public WorkspaceAccessGuard(WorkspaceRepository workspaceRepository) {
        this.workspaceRepository = workspaceRepository;
    }

    public void requireMember(UUID workspaceId, UUID userId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, userId)) {
            throw new ForbiddenException();
        }
    }

    public Workspace getWorkspaceForMember(UUID workspaceId, UUID userId) {
        return workspaceRepository.findByIdAndMemberId(workspaceId, userId)
                .orElseThrow(ForbiddenException::new);
    }

    public void requireOwner(Workspace workspace, UUID userId) {
        if (!workspace.isOwnedBy(userId)) {
            throw new ForbiddenException();
        }
    }
}
