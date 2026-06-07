package com.mir.homesync.domain.workspace.dto;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceResponse implements ResponseDto {
    @NotNull
    private UUID id;

    @NotBlank
    private String name;

    @NotNull
    private UUID ownerId;

    private String icon;

    private String color;

    @NotNull
    private Instant createdAt;

    private List<UUID> userIds;

    public WorkspaceResponse(Workspace workspace){
        this.id = workspace.getId();
        this.name = workspace.getName();
        this.icon = workspace.getIcon();
        this.color = workspace.getColor();
        this.createdAt = workspace.getCreatedAt();
        this.ownerId = workspace.getOwner().getId();
        this.userIds = workspace.getMembers().stream().map(User::getId).toList();
    }
}
