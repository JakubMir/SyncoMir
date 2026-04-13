package com.mir.homesync.domain.workspace.dto;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.utils.response.ResponseDto;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceMemberResponse implements ResponseDto {
    private UUID id;
    private String name;
    private String email;

    public WorkspaceMemberResponse(User user) {
        this.id = user.getId();
        this.name = user.getName();
        this.email = user.getEmail();
    }
}
