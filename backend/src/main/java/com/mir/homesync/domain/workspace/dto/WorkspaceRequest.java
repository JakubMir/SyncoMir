package com.mir.homesync.domain.workspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceRequest {
    @NotBlank
    private String name;

    @NotNull
    private UUID ownerId;

    private String icon;

    private String color;
}
