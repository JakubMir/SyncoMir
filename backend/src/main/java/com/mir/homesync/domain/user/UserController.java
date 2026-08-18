package com.mir.homesync.domain.user;

import com.mir.homesync.domain.user.dto.*;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("users")
@Validated
public class UserController {
    private final UserService userService;
    private final WorkspaceSseService sseService;

    @Autowired
    public UserController(UserService userService, WorkspaceSseService sseService){
        this.userService = userService;
        this.sseService = sseService;
    }

    @GetMapping(value = "/me/events", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter subscribeToMyEvents(
            @AuthenticationPrincipal User currentUser,
            HttpServletResponse response
    ) {
        response.setHeader("X-Accel-Buffering", "no");
        response.setHeader("Cache-Control", "no-cache");
        return sseService.subscribe(currentUser.getId());
    }

    @GetMapping(value = "/me", produces = "application/json")
    public ObjectResponse<UserResponse> getMyProfile(@AuthenticationPrincipal User currentUser){
        User user = userService.getById(currentUser.getId()).orElseThrow(NotFoundException::new);
        return ObjectResponse.of(user, UserResponse::new);
    }

    @PutMapping(value = "/me", produces = "application/json")
    @ResponseStatus(HttpStatus.OK)
    @Valid
    public ObjectResponse<UserResponse> updateMyProfile(
            @AuthenticationPrincipal User currentUser,
            @RequestBody @Valid UserUpdateRequest userUpdateRequest){
        User user = userService.updateUser(currentUser.getId(), userUpdateRequest);
        return ObjectResponse.of(user, UserResponse::new);
    }

    @PatchMapping(value = "/me/password", produces = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changeMyPassword(
            @AuthenticationPrincipal User currentUser,
            @RequestBody @Valid PasswordChangeRequest passwordChangeRequest){
        userService.changePassword(currentUser.getId(), passwordChangeRequest);
    }

    @DeleteMapping(value = "/me")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteMyAccount(@AuthenticationPrincipal User currentUser){
        userService.deleteUser(currentUser.getId());
    }

    @PostMapping(value = "/search", produces = "application/json")
    @ResponseStatus(HttpStatus.OK)
    @Valid
    public ObjectResponse<UserResponse> searchUser(@RequestBody @Valid UserSearchRequest userRequest){
        User user = userService.getByEmail(userRequest.getEmail())
                .orElseThrow(NotFoundException::new);
        return ObjectResponse.of(user, UserResponse::new);
    }
}
