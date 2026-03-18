package com.mir.homesync.domain.workspace.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceUpdateMembersRequest {
    @NotEmpty
    @Size(max = 50)
    private List<UUID> userIds;
}
