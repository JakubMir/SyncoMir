package com.mir.homesync.domain.workspace.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceUpdateRequest {
    @NotBlank
    @Size(max = 50)
    private String name;

    private String icon;

    private String color;
}
