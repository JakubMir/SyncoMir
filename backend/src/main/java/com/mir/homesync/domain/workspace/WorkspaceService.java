package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserService;
import com.mir.homesync.domain.workspace.dto.WorkspaceRequest;
import com.mir.homesync.utils.exceptions.NotFoundException;
import jakarta.transaction.Transactional;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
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
    public Workspace createWorkspace(WorkspaceRequest workspaceRequest){
        User owner = userService.getById(workspaceRequest.getOwnerId())
                .orElseThrow(NotFoundException::new);

        Workspace workspace = new Workspace(workspaceRequest.getName(), owner);
        workspace.setIcon(workspaceRequest.getIcon());
        workspace.setColor(workspaceRequest.getColor());

        return repository.save(workspace);
    }

    public Optional<Workspace> getById(UUID id){
        return repository.findById(id);
    }

    @Transactional
    public List<Workspace> getWorkspacesByMember(UUID userId){
        return repository.findAllByMembers_Id(userId);
    }

    @Transactional
    public void addMembers(UUID workspaceId, List<UUID> userIds) {
        Workspace workspace = repository.findById(workspaceId)
                .orElseThrow(NotFoundException::new);

        List<User> newMembers = userService.getUsersByIds(userIds);

        // Check for invalid user ids -> transactions must be atomic
        if (newMembers.size() != userIds.size()) {
            throw new NotFoundException();
        }

        newMembers.forEach(workspace::addMember);

        repository.save(workspace);
    }

    public void deleteWorkspace(UUID id) {
        repository.deleteById(id);
    }
}
