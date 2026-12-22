package com.mir.homesync.domain.user.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.validator.constraints.Length;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class PasswordChangeRequest {
    @NotBlank
    @Length(max = 72)
    private String oldPassword;

    @NotBlank
    @Length(min = 6, max = 72)
    private String newPassword;
}
