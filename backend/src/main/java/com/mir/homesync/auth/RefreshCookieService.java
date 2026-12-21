package com.mir.homesync.auth;

import com.mir.homesync.utils.exceptions.ForbiddenException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.ResponseCookie;
import org.springframework.stereotype.Service;

import java.time.Duration;

/**
 * Manages HttpOnly refresh token cookies and lightweight CSRF header validation
 * for cookie-authenticated endpoints (/auth/refresh, /auth/logout).
 */
@Service
public class RefreshCookieService {

    public static final String COOKIE_NAME = "homesync_refresh_token";
    public static final String CSRF_HEADER_NAME = "X-Requested-With";

    private final boolean secure;
    private final String sameSite;
    private final String path;

    public RefreshCookieService(
            @Value("${homesync.cookie.secure:true}") boolean secure,
            @Value("${homesync.cookie.same-site:Lax}") String sameSite,
            @Value("${homesync.cookie.path:/}") String path
    ) {
        this.secure = secure;
        this.sameSite = sameSite;
        this.path = path;
    }

    public ResponseCookie createRefreshCookie(String rawToken, long maxAgeMs) {
        return ResponseCookie.from(COOKIE_NAME, rawToken)
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path(path)
                .maxAge(Duration.ofMillis(maxAgeMs))
                .build();
    }

    public ResponseCookie clearRefreshCookie() {
        return ResponseCookie.from(COOKIE_NAME, "")
                .httpOnly(true)
                .secure(secure)
                .sameSite(sameSite)
                .path(path)
                .maxAge(Duration.ZERO)
                .build();
    }

    // Defense-in-depth CSRF check: cross-site HTML forms cannot attach custom headers
    public void requireCsrfHeader(String headerValue) {
        if (headerValue == null || headerValue.isBlank()) {
            throw new ForbiddenException("Missing CSRF protection header");
        }
    }
}
