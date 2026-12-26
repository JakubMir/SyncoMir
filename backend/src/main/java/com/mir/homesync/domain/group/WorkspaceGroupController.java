package com.mir.homesync.domain.group;

import com.mir.homesync.domain.group.dto.WorkspaceGroupRequest;
import com.mir.homesync.domain.group.dto.WorkspaceGroupResponse;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.utils.response.ArrayResponse;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;
import java.util.function.Function;

@RestController
@RequestMapping("groups")
@Validated
public class WorkspaceGroupController {

    private final WorkspaceGroupService groupService;

    public WorkspaceGroupController(WorkspaceGroupService groupService) {
        this.groupService = groupService;
    }

    @GetMapping(produces = "application/json")
    public ArrayResponse<WorkspaceGroupResponse> getVisibleGroups(@AuthenticationPrincipal User currentUser) {
        List<WorkspaceGroupResponse> groups = groupService.getVisibleGroups(currentUser.getId());
        return ArrayResponse.of(groups, Function.identity());
    }

    @GetMapping(value = "/{groupId}", produces = "application/json")
    public ObjectResponse<WorkspaceGroupResponse> getGroup(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal User currentUser
    ) {
        return ObjectResponse.of(groupService.getVisibleGroup(groupId, currentUser.getId()));
    }

    @PostMapping(value = "/create", consumes = "application/json", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectResponse<WorkspaceGroupResponse> createGroup(
            @RequestBody @Valid WorkspaceGroupRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ObjectResponse.of(groupService.createGroup(request, currentUser.getId()));
    }

    @PutMapping(value = "/{groupId}", consumes = "application/json", produces = "application/json")
    public ObjectResponse<WorkspaceGroupResponse> updateGroup(
            @PathVariable UUID groupId,
            @RequestBody @Valid WorkspaceGroupRequest request,
            @AuthenticationPrincipal User currentUser
    ) {
        return ObjectResponse.of(groupService.updateGroup(groupId, request, currentUser.getId()));
    }

    @DeleteMapping(value = "/{groupId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGroup(
            @PathVariable UUID groupId,
            @AuthenticationPrincipal User currentUser
    ) {
        groupService.deleteGroup(groupId, currentUser.getId());
    }
}
