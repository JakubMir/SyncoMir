package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserService;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import com.mir.homesync.domain.workspace.dto.WorkspaceUpdateRequest;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.ValidationUtils;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@Service
public class WorkspaceService {
    private final WorkspaceRepository repository;
    private final UserService userService;

    public WorkspaceService(WorkspaceRepository workspaceRepository, UserService userService){
        this.repository = workspaceRepository;
        this.userService = userService;
    }

    @Transactional
    public Workspace createWorkspace(WorkspaceRequest workspaceRequest, UUID currentUserId){
        User owner = userService.getById(currentUserId)
                .orElseThrow(NotFoundException::new);

        Workspace workspace = new Workspace(workspaceRequest.getName(), owner);
        workspace.setIcon(workspaceRequest.getIcon());
        workspace.setColor(workspaceRequest.getColor());

        return repository.save(workspace);
    }

    @Transactional(readOnly = true)
    public Workspace getWorkspaceForMember(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        boolean isMember = workspace.getMembers().stream()
                .anyMatch(u -> u.getId().equals(currentUserId));

        if (!isMember) {
            throw new ForbiddenException();
        }
        return workspace;
    }

    @Transactional(readOnly = true)
    public List<Workspace> getWorkspacesByMember(UUID currentUserId){
        return repository.findAllByMembers_IdOrderByCreatedAtDesc(currentUserId);
    }

    @Transactional(readOnly = true)
    public Set<User> getWorkspaceMembers(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = getWorkspaceForMember(workspaceId, currentUserId); // Recycle ownership
        return workspace.getMembers();
    }

    @Transactional
    public void addMembers(UUID workspaceId, List<UUID> userIds, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }

        List<User> newMembers = userService.getUsersByIds(userIds);
        ValidationUtils.requireSameSize(newMembers, userIds, NotFoundException::new);

        newMembers.forEach(workspace::addMember);
        repository.save(workspace);
    }

    @Transactional
    public void removeMembers(UUID workspaceId, List<UUID> userIds, UUID currentUserId){
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        boolean isOwner = workspace.getOwner().getId().equals(currentUserId);
        boolean isLeaving = userIds.size() == 1 && userIds.contains(currentUserId);

        // Only owner can remove members OR member can remove himself
        if (!isOwner && !isLeaving) {
            throw new ForbiddenException();
        }

        if (userIds.contains(workspace.getOwner().getId())) {
            throw new BadRequestException(); // Cant remove owner
        }

        List<User> usersToRemove = userService.getUsersByIds(userIds);
        ValidationUtils.requireSameSize(usersToRemove, userIds, NotFoundException::new);

        usersToRemove.forEach(workspace::removeMember);
        repository.save(workspace);
    }

    @Transactional
    public void deleteWorkspace(UUID workspaceId, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }

        for (User member : workspace.getMembers()) {
            member.getWorkspaces().remove(workspace);
        }
        workspace.getMembers().clear();
        repository.delete(workspace);
    }

    @Transactional
    public Workspace updateWorkspace(UUID workspaceId, WorkspaceUpdateRequest request, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new ForbiddenException();
        }

        workspace.setName(request.getName());
        workspace.setIcon(request.getIcon());
        workspace.setColor(request.getColor());
        return repository.save(workspace);
    }

    @Transactional
    public void changeOwner(UUID workspaceId, UUID newOwnerId, UUID currentUserId) {
        Workspace workspace = repository.findById(workspaceId).orElseThrow(NotFoundException::new);

        if (!workspace.getOwner().getId().equals(currentUserId)) {
            throw new UnauthorizedException();
        }

        User newOwner = userService.getById(newOwnerId).orElseThrow(NotFoundException::new);

        workspace.addMember(newOwner); // If new owner is not member
        workspace.setOwner(newOwner);
        repository.save(workspace);
    }
}