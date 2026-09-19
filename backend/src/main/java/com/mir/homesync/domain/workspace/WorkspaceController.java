package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.dto.*;
import com.mir.homesync.utils.response.ArrayResponse;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

@RestController
@RequestMapping("workspaces")
@Validated
public class WorkspaceController {
    private final WorkspaceService workspaceService;
    private final WorkspaceOverviewFacade overviewFacade;

    @Autowired
    public WorkspaceController(WorkspaceService workspaceService, WorkspaceOverviewFacade overviewFacade){
        this.workspaceService = workspaceService;
        this.overviewFacade = overviewFacade;
    }

    @PostMapping(value = "/create", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    @Valid
    public ObjectResponse<WorkspaceResponse> createWorkspace(
            @RequestBody @Valid WorkspaceRequest workspaceRequest,
            @AuthenticationPrincipal User currentUser){
        Workspace savedWorkspace = workspaceService.createWorkspace(workspaceRequest, currentUser.getId());
        return ObjectResponse.of(savedWorkspace, WorkspaceResponse::new);
    }

    @GetMapping(value = "/{id}", produces = "application/json")
    public ObjectResponse<WorkspaceResponse> getWorkspace(@PathVariable UUID id, @AuthenticationPrincipal User currentUser){
        Workspace workspace = workspaceService.getWorkspaceForMember(id, currentUser.getId());
        return ObjectResponse.of(workspace, WorkspaceResponse::new);
    }

    @GetMapping(value = "/mine", produces = "application/json")
    public ArrayResponse<WorkspaceSummaryResponse> getMyWorkspaces(@AuthenticationPrincipal User currentUser){
        List<Workspace> workspaces = workspaceService.getWorkspacesByMember(currentUser.getId());
        return ArrayResponse.of(workspaces, WorkspaceSummaryResponse::new);
    }

    @GetMapping(value = "/{id}/overview", produces = "application/json")
    public ObjectResponse<WorkspaceOverviewResponse> getWorkspaceOverview(
            @PathVariable UUID id,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate clientDate,
            @AuthenticationPrincipal User currentUser) {

        WorkspaceOverviewResponse overview = overviewFacade.getOverview(id, clientDate, currentUser.getId());
        return ObjectResponse.of(overview);
    }

    @GetMapping(value = "/{id}/members", produces = "application/json")
    public ArrayResponse<WorkspaceMemberResponse> getWorkspaceMembers(@PathVariable UUID id, @AuthenticationPrincipal User currentUser){
        Set<User> members = workspaceService.getWorkspaceMembers(id, currentUser.getId());
        return ArrayResponse.of(members, WorkspaceMemberResponse::new);
    }

    @PostMapping(value = "/{id}/members", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void addMembers(
            @PathVariable UUID id,
            @RequestBody @Valid WorkspaceUpdateMembersRequest request,
            @AuthenticationPrincipal User currentUser){
        workspaceService.addMembers(id, request.getEmails(), currentUser.getId());
    }

    @PatchMapping(value = "/{id}/members", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMembers(
            @PathVariable UUID id,
            @RequestBody @Valid WorkspaceUpdateMembersRequest request,
            @AuthenticationPrincipal User currentUser) {
        workspaceService.removeMembers(id, request.getEmails(), currentUser);
    }

    @DeleteMapping(value = "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteWorkspace(@PathVariable UUID id, @AuthenticationPrincipal User currentUser){
        workspaceService.deleteWorkspace(id, currentUser.getId());
    }

    @PatchMapping(value = "/{id}", consumes = "application/json", produces = "application/json")
    public ObjectResponse<WorkspaceResponse> updateWorkspace(
            @PathVariable UUID id,
            @RequestBody @Valid WorkspaceUpdateRequest request,
            @AuthenticationPrincipal User currentUser) {
        Workspace updated = workspaceService.updateWorkspace(id, request, currentUser.getId());
        return ObjectResponse.of(updated, WorkspaceResponse::new);
    }

    @PatchMapping(value = "/{id}/owner", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changeOwner(
            @PathVariable UUID id,
            @RequestBody @Valid ChangeOwnerRequest request,
            @AuthenticationPrincipal User currentUser) {
        workspaceService.changeOwner(id, request.getNewOwnerId(), currentUser.getId());
    }
}