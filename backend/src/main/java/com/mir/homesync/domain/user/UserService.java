package com.mir.homesync.domain.user;

import com.mir.homesync.utils.exceptions.ConflictException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.Optional;

@Service
public class UserService {
    private final UserRepository repository;

    private final BCryptPasswordEncoder passwordEncoder;

    public UserService(UserRepository repository, BCryptPasswordEncoder passwordEncoder) {
        this.repository = repository;
        this.passwordEncoder = passwordEncoder;
    }

    public User registerUser(UserRequest userRequest){
        if (repository.findByEmail(userRequest.getEmail()).isPresent()) {
            throw new ConflictException();
        }

        String hash = passwordEncoder.encode(userRequest.getPassword());
        User user = new User(userRequest.getEmail(), hash, userRequest.getName());

        return repository.save(user);
    }
}
