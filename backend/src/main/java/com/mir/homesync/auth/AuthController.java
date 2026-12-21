package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.workspace.WorkspaceInviteService;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("auth")
public class AuthController {
    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final WorkspaceInviteService workspaceInviteService;
    private final RefreshCookieService refreshCookieService;

    public AuthController(
            AuthService authService,
            PasswordResetService passwordResetService,
            WorkspaceInviteService workspaceInviteService,
            RefreshCookieService refreshCookieService
    ) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.workspaceInviteService = workspaceInviteService;
        this.refreshCookieService = refreshCookieService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectResponse<AuthResponse> register(
            @RequestBody @Valid RegisterRequest request,
            HttpServletResponse httpResponse
    ) {
        AuthSessionResult session = authService.register(request);
        attachRefreshCookie(httpResponse, session);
        return ObjectResponse.of(session.response());
    }

    @PostMapping("/login")
    public ObjectResponse<AuthResponse> login(
            @RequestBody @Valid LoginRequest request,
            HttpServletResponse httpResponse
    ) {
        AuthSessionResult session = authService.login(request);
        attachRefreshCookie(httpResponse, session);
        return ObjectResponse.of(session.response());
    }

    @PostMapping("/google")
    public ObjectResponse<AuthResponse> googleLogin(
            @RequestBody @Valid GoogleLoginRequest request,
            HttpServletResponse httpResponse
    ) {
        AuthSessionResult session = authService.loginWithGoogle(request);
        attachRefreshCookie(httpResponse, session);
        return ObjectResponse.of(session.response());
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(
            @RequestHeader(value = RefreshCookieService.CSRF_HEADER_NAME, required = false) String csrfHeader,
            @CookieValue(value = RefreshCookieService.COOKIE_NAME, required = false) String refreshToken,
            HttpServletResponse httpResponse
    ) {
        refreshCookieService.requireCsrfHeader(csrfHeader);
        authService.logout(refreshToken);
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, refreshCookieService.clearRefreshCookie().toString());
    }

    @GetMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void validateResetToken(@RequestParam String token) {
        passwordResetService.validateResetToken(token);
    }

    @PostMapping("/forgot-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void forgotPassword(@RequestBody @Valid ForgotPasswordRequest request) {
        passwordResetService.forgotPassword(request);
    }

    @PostMapping("/reset-password")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void resetPassword(@RequestBody @Valid ResetPasswordRequest request) {
        passwordResetService.resetPassword(request);
    }

    @PostMapping("/refresh")
    public ObjectResponse<AuthResponse> refresh(
            @RequestHeader(value = RefreshCookieService.CSRF_HEADER_NAME, required = false) String csrfHeader,
            @CookieValue(value = RefreshCookieService.COOKIE_NAME, required = false) String refreshToken,
            HttpServletResponse httpResponse
    ) {
        refreshCookieService.requireCsrfHeader(csrfHeader);
        try {
            AuthSessionResult session = authService.refreshToken(refreshToken);
            attachRefreshCookie(httpResponse, session);
            return ObjectResponse.of(session.response());
        } catch (UnauthorizedException ex) {
            // Evict invalid or expired refresh cookie from the browser
            httpResponse.addHeader(HttpHeaders.SET_COOKIE, refreshCookieService.clearRefreshCookie().toString());
            throw ex;
        }
    }

    @GetMapping("/verify-invite")
    public ObjectResponse<InviteVerifyResponse> verifyInvite(@RequestParam String token) {
        InviteVerifyResponse response = workspaceInviteService.verifyInviteToken(token);
        return ObjectResponse.of(response);
    }

    private void attachRefreshCookie(HttpServletResponse httpResponse, AuthSessionResult session) {
        String cookieHeader = refreshCookieService
                .createRefreshCookie(session.refreshToken(), session.refreshExpirationMs())
                .toString();
        httpResponse.addHeader(HttpHeaders.SET_COOKIE, cookieHeader);
    }
}
