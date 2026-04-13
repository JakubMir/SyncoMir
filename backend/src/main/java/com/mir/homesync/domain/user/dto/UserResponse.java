package com.mir.homesync.domain.user.dto;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserResponse implements ResponseDto {
    @NotNull
    private UUID id;

    @NotBlank
    @Email
    private String email;

    @NotBlank
    private String name;

    private List<UUID> workspaceIds;

    public UserResponse(User user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.name = user.getName();
        this.workspaceIds = user.getWorkspaces().stream().map(Workspace::getId).toList();
    }
}
