package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.dto.*;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.response.ArrayResponse;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.apache.coyote.BadRequestException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("workspaces")
@Validated
public class WorkspaceController {
    private final WorkspaceService workspaceService;

    @Autowired
    public WorkspaceController(WorkspaceService workspaceService){
        this.workspaceService = workspaceService;
    }

    @PostMapping(value = "/create", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    @Valid
    public ObjectResponse<WorkspaceResponse> createWorkspace(@RequestBody @Valid WorkspaceRequest workspaceRequest){
        Workspace savedWorkspace = workspaceService.createWorkspace(workspaceRequest);
        return ObjectResponse.of(savedWorkspace, WorkspaceResponse::new);
    }

    @GetMapping(value = "/{id}", produces = "application/json")
    @Valid
    public ObjectResponse<WorkspaceResponse> getWorkspace(@PathVariable UUID id){
        Workspace workspace = workspaceService.getById(id)
                .orElseThrow(NotFoundException::new);
        return ObjectResponse.of(workspace, WorkspaceResponse::new);
    }

    @GetMapping(value = "/member/{userId}", produces = "application/json")
    @Valid
    public ArrayResponse<WorkspaceSummaryResponse> getWorkspacesByMember(@PathVariable UUID userId){
        List<Workspace> workspaces = workspaceService.getWorkspacesByMember(userId);
        return ArrayResponse.of(workspaces, WorkspaceSummaryResponse::new);
    }

    @PostMapping(value = "/{id}/members", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addMembers(@PathVariable UUID id, @RequestBody @Valid WorkspaceUpdateMembersRequest request){
        workspaceService.addMembers(id, request.getUserIds());
    }

    @PatchMapping(value = "/{id}/members", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMembers(@PathVariable UUID id, @RequestBody @Valid WorkspaceUpdateMembersRequest request) {
        workspaceService.removeMembers(id, request.getUserIds());
    }

    @DeleteMapping(value = "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteWorkspace(@PathVariable UUID id){
        workspaceService.deleteWorkspace(id);
    }

    @GetMapping(value = "/{id}/members", produces = "application/json")
    @Valid
    public ArrayResponse<WorkspaceMemberResponse> getWorkspaceMembers(@PathVariable UUID id){
        Set<User> members = workspaceService.getWorkspaceMembers(id);
        return ArrayResponse.of(members, WorkspaceMemberResponse::new);
    }

    // TODO update workspace - only owner can update ws
    // TODO change workspace owner - only owner can update ws
}
