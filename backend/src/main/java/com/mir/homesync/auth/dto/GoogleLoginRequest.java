package com.mir.homesync.auth.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class GoogleLoginRequest {
    @NotBlank
    private String idToken;

    private String token;

    public GoogleLoginRequest(String idToken){
        this.idToken = idToken;
        this.token = null;
    }
}
