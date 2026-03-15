package com.mir.homesync.domain.user;

import com.mir.homesync.domain.workspace.Workspace;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import org.hibernate.validator.constraints.Length;

import java.util.List;
import java.util.UUID;

@Data
@AllArgsConstructor
public class UserResponse {
    @NotNull
    private UUID id;

    @NotBlank
    @Email
    private String email;

    @NotBlank()
    private String name;

    private List<UUID> workspaceIds;

    public UserResponse(User user) {
        this.id = user.getId();
        this.email = user.getEmail();
        this.name = user.getName();
        this.workspaceIds = user.getWorkspaces().stream().map(Workspace::getId).toList();
    }
}
