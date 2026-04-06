package com.mir.homesync.domain.user;

import com.mir.homesync.domain.user.dto.*;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("users")
@Validated
public class UserController {
    private final UserService userService;

    @Autowired
    public UserController(UserService userService){
        this.userService = userService;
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
