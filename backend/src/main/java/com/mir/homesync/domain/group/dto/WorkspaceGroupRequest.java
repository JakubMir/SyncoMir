package com.mir.homesync.domain.group.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceGroupRequest {

    @NotBlank(message = "Group name is required")
    @Size(min = 1, max = 50, message = "Group name must be between 1 and 50 characters")
    private String name;

    @Size(max = 50)
    private String icon;

    @Size(max = 50)
    private String color;

    private boolean shared;

    @NotNull(message = "At least 2 workspaces are required")
    @Size(min = 2, max = 10, message = "A group must contain between 2 and 10 workspaces")
    private List<UUID> workspaceIds;
}
