package com.mir.homesync.domain.user;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import org.hibernate.validator.constraints.Length;

@Data
@AllArgsConstructor
public class UserRequest {
    @NotBlank
    @Email
    private String email;

    @NotBlank()
    @Length(min = 2, max = 50)
    private String name;

    @NotBlank
    @Length(min = 6, max = 20)
    private String password;
}
