package com.mir.homesync.domain.workspace.dto;

import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceSummaryResponse implements ResponseDto {
    @NotNull
    private UUID id;

    @NotBlank
    private String name;

    private String icon;

    private String color;

    @NotNull
    private UUID ownerId;

    private int memberCount;

    @NotNull
    private Instant createdAt;

    public WorkspaceSummaryResponse(Workspace workspace) {
        this.id = workspace.getId();
        this.name = workspace.getName();
        this.icon = workspace.getIcon();
        this.color = workspace.getColor();
        this.ownerId = workspace.getOwner().getId();
        this.memberCount = workspace.getMembers().size();
        this.createdAt = workspace.getCreatedAt();
    }
}
