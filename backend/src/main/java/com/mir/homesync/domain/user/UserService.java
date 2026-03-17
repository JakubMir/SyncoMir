package com.mir.homesync.domain.user;

import com.mir.homesync.domain.user.dto.PasswordChangeRequest;
import com.mir.homesync.domain.user.dto.UserRequest;
import com.mir.homesync.domain.user.dto.UserUpdateRequest;
import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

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

    public Optional<User> getById(UUID id){
        return repository.findById(id);
    }

    public List<User> getUsersByIds(List<UUID> userIds) {
        return repository.findAllById(userIds);
    }

    public Optional<User> getByEmail(String email){
        return repository.findByEmail(email);
    }

    public User updateUser(UUID id, UserUpdateRequest request){
        User user = repository.findById(id).orElseThrow(NotFoundException::new);

        // check if email is taken
        if (repository.findByEmail(request.getEmail()).isPresent() &&
                !user.getEmail().equals(request.getEmail()) ) {
            throw new ConflictException();
        }

        user.setName(request.getName());
        user.setEmail(request.getEmail());
        return repository.save(user);
    }

    public void changePassword(UUID id, PasswordChangeRequest request) {
        User user = repository.findById(id).orElseThrow(NotFoundException::new);

        // check if user knows his old password
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException();
        }

        user.setPasswordHash(passwordEncoder.encode(request.getNewPassword()));
        repository.save(user);
    }

    public void deleteUser(UUID id) {
        repository.deleteById(id);
    }
}
