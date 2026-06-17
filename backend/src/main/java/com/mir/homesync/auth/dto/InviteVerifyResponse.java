package com.mir.homesync.auth.dto;

import com.mir.homesync.utils.response.ResponseDto;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class InviteVerifyResponse implements ResponseDto {
    private String email;
    private String workspaceName;
}
