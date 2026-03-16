package com.mir.homesync.domain.workspace;

import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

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
}
