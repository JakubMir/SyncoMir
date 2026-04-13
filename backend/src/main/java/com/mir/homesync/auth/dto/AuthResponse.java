package com.mir.homesync.auth.dto;

import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class AuthResponse implements ResponseDto {
    @NotNull
    UUID userId;

    @NotBlank
    @Email
    String email;

    String accessToken;

    String refreshToken;

    String name;
}
