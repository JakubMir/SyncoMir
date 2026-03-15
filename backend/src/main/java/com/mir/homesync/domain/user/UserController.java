package com.mir.homesync.domain.user;

import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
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

    @PostMapping(value = "/register", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    @Valid
    public ObjectResponse<UserResponse> registerUser(@RequestBody @Valid UserRequest userRequest){
        User user = userService.registerUser(userRequest);
        return ObjectResponse.of(user, UserResponse::new);
    }
}
