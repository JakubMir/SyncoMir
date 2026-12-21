package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.AuthResponse;

/**
 * Internal auth service result separating public JSON payload from the HttpOnly refresh cookie value.
 */
public record AuthSessionResult(
        AuthResponse response,
        String refreshToken,
        long refreshExpirationMs
) {
}
