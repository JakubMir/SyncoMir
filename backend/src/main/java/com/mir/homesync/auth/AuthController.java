package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.*;
import com.mir.homesync.domain.workspace.WorkspaceInviteService;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("auth")
public class AuthController {
    private final AuthService authService;
    private final PasswordResetService passwordResetService;
    private final WorkspaceInviteService workspaceInviteService;

    public AuthController(
            AuthService authService,
            PasswordResetService passwordResetService,
            WorkspaceInviteService workspaceInviteService
    ) {
        this.authService = authService;
        this.passwordResetService = passwordResetService;
        this.workspaceInviteService = workspaceInviteService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectResponse<AuthResponse> register(@RequestBody @Valid RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ObjectResponse.of(response);
    }

    @PostMapping("/login")
    public ObjectResponse<AuthResponse> login(@RequestBody @Valid LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ObjectResponse.of(response);
    }

    @PostMapping("/google")
    public ObjectResponse<AuthResponse> googleLogin(@RequestBody @Valid GoogleLoginRequest request) {
        AuthResponse response = authService.loginWithGoogle(request);
        return ObjectResponse.of(response);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@RequestBody @Valid LogoutRequest request){
        authService.logout(request.getRefreshToken());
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
    public ObjectResponse<AuthResponse> refresh(@RequestBody @Valid RefreshTokenRequest request) {
        AuthResponse response = authService.refreshToken(request);
        return ObjectResponse.of(response);
    }

    @GetMapping("/verify-invite")
    public ObjectResponse<InviteVerifyResponse> verifyInvite(@RequestParam String token) {
        InviteVerifyResponse response = workspaceInviteService.verifyInviteToken(token);
        return ObjectResponse.of(response);
    }
}