package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.AuthResponse;
import com.mir.homesync.auth.dto.LoginRequest;
import com.mir.homesync.auth.dto.LogoutRequest;
import com.mir.homesync.auth.dto.RegisterRequest;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("auth")
public class AuthController {
    private final AuthService authService;

    @Autowired
    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    @ResponseStatus(HttpStatus.CREATED)
    public ObjectResponse<AuthResponse> register(@RequestBody @Valid RegisterRequest request) {
        AuthResponse response = authService.register(request);
        return ObjectResponse.of(response, r->r);
    }

    @PostMapping("/login")
    public ObjectResponse<AuthResponse> login(@RequestBody @Valid LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ObjectResponse.of(response, r->r);
    }

    @PostMapping("/logout")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void logout(@RequestBody @Valid LogoutRequest request){
        authService.logout(request.getRefreshToken());
    }
}