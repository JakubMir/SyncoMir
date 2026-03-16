package com.mir.homesync.domain.user;

import com.mir.homesync.domain.user.dto.*;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("users")
@Validated
public class UserController {
    private final UserService userService;

    @Autowired
    public UserController(UserService userService){
        this.userService = userService;
    }

    @PostMapping(value = "/register", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    @Valid
    public ObjectResponse<UserResponse> registerUser(@RequestBody @Valid UserRequest userRequest){
        User user = userService.registerUser(userRequest);
        return ObjectResponse.of(user, UserResponse::new);
    }

    @GetMapping(value = "/{id}", produces = "application/json")
    @Valid
    public ObjectResponse<UserResponse> getUser(@PathVariable UUID id){
        User user = userService.getById(id)
                .orElseThrow(NotFoundException::new);
        return ObjectResponse.of(user, UserResponse::new);
    }

    @PostMapping(value = "/search", produces = "application/json")
    @ResponseStatus(HttpStatus.OK)
    @Valid
    public ObjectResponse<UserResponse> searchUser(@RequestBody @Valid UserSearchRequest userRequest){
        User user = userService.getByEmail(userRequest.getEmail())
                .orElseThrow(NotFoundException::new);
        return ObjectResponse.of(user, UserResponse::new);
    }

    @PutMapping(value = "/{id}", produces = "application/json")
    @ResponseStatus(HttpStatus.OK)
    @Valid
    public ObjectResponse<UserResponse> updateUser(@PathVariable UUID id, @RequestBody @Valid UserUpdateRequest userUpdateRequest){
        User user = userService.updateUser(id, userUpdateRequest);
        return ObjectResponse.of(user, UserResponse::new);
    }

    @PatchMapping(value = "/{id}/password", produces = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void changePassword(@PathVariable UUID id, @RequestBody @Valid PasswordChangeRequest passwordChangeRequest){
        userService.changePassword(id, passwordChangeRequest);
    }

    @DeleteMapping(value = "/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteUser(@PathVariable UUID id){
        userService.deleteUser(id);
    }
}
