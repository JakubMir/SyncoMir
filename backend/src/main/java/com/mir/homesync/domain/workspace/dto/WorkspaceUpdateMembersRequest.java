package com.mir.homesync.domain.workspace.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceUpdateMembersRequest {
    @NotEmpty
    @Size(max = 50)
    private List<String> emails;
}
