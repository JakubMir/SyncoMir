package com.mir.homesync.domain.group.dto;

import com.mir.homesync.domain.group.WorkspaceGroup;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.dto.WorkspaceSummaryResponse;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceGroupResponse implements ResponseDto {

    @NotNull
    private UUID id;

    @NotBlank
    private String name;

    private String icon;

    private String color;

    @NotNull
    private UUID ownerId;

    private boolean shared;

    @NotNull
    private Instant createdAt;

    @NotNull
    private List<WorkspaceSummaryResponse> workspaces;

    public WorkspaceGroupResponse(WorkspaceGroup group, List<Workspace> visibleWorkspaces) {
        this.id = group.getId();
        this.name = group.getName();
        this.icon = group.getIcon();
        this.color = group.getColor();
        this.ownerId = group.getOwner().getId();
        this.shared = group.isShared();
        this.createdAt = group.getCreatedAt();
        this.workspaces = visibleWorkspaces.stream()
                .sorted(Comparator.comparing(
                        Workspace::getCreatedAt,
                        Comparator.nullsLast(Comparator.reverseOrder())
                ))
                .map(WorkspaceSummaryResponse::new)
                .toList();
    }
}
