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

    /** Defaults to true when omitted so social sign-in stays signed in across mobile/PWA restarts. */
    private Boolean rememberMe;

    public GoogleLoginRequest(String idToken) {
        this.idToken = idToken;
        this.token = null;
        this.rememberMe = null;
    }

    public GoogleLoginRequest(String idToken, String token) {
        this.idToken = idToken;
        this.token = token;
        this.rememberMe = null;
    }
}
