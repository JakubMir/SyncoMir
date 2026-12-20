package com.mir.homesync.events;

import lombok.AllArgsConstructor;
import lombok.Getter;

@Getter
@AllArgsConstructor
public class PasswordResetRequestedEvent {
    private final String email;
    private final String resetToken;
}
