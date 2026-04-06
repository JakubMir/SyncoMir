package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.AuthResponse;
import com.mir.homesync.auth.dto.LoginRequest;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.dto.UserRequest;
import com.mir.homesync.domain.user.dto.UserResponse;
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
    public ObjectResponse<UserResponse> register(@RequestBody @Valid UserRequest request) {
        User user = authService.register(request);
        return ObjectResponse.of(user, UserResponse::new);
    }

    @PostMapping("/login")
    public ObjectResponse<AuthResponse> login(@RequestBody @Valid LoginRequest request) {
        AuthResponse response = authService.login(request);
        return ObjectResponse.of(response, r->r);
    }
}