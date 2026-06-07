package com.mir.homesync.events;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UserInvitedEvent {
    private String email;
    private String workspaceName;
    private String inviteToken; // Null if user exists
    private boolean isNewUser;
}
