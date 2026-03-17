package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.dto.UserResponse;
import com.mir.homesync.domain.user.dto.UserSearchRequest;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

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

    @DeleteMapping(value = "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteWorkspace(@PathVariable UUID id){
        workspaceService.deleteWorkspace(id);
    }

    //todo get all ws members ?
}
