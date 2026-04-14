package com.mir.homesync.auth;

import com.mir.homesync.auth.dto.AuthResponse;
import com.mir.homesync.auth.dto.GoogleLoginRequest;
import com.mir.homesync.auth.dto.LoginRequest;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.auth.dto.RegisterRequest;
import com.mir.homesync.utils.exceptions.ConflictException;
import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.AuthUtils;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.client.RestTemplate;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.nio.charset.StandardCharsets;
import java.util.Base64;

import java.time.Instant;
import java.util.Map;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final BCryptPasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    @Value("${homesync.jwt.refresh-expiration}")
    private long refreshExpiration;

    @Value("${homesync.jwt.refresh-remember-expiration}")
    private long refreshRememberExpiration;

    private final RestTemplate restTemplate;

    public AuthService(UserRepository userRepository, RefreshTokenRepository refreshTokenRepository, BCryptPasswordEncoder passwordEncoder, JwtService jwtService, RestTemplate restTemplate) {
        this.userRepository = userRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.restTemplate = restTemplate;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        if (userRepository.findByEmail(request.getEmail()).isPresent()) {
            throw new ConflictException();
        }

        String hash = passwordEncoder.encode(request.getPassword());
        User user = new User(request.getEmail(), hash, request.getName());

        userRepository.save(user);

        String accessToken = jwtService.generateToken(user.getEmail());
        String refreshTokenStr = UUID.randomUUID().toString();

        saveRefreshToken(user, refreshTokenStr, refreshExpiration);

        return new AuthResponse(
                user.getId(),
                user.getEmail(),
                accessToken,
                refreshTokenStr,
                user.getName()
        );
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(UnauthorizedException::new);

        if (!passwordEncoder.matches(request.getPassword(), user.getPasswordHash())) {
            throw new UnauthorizedException();
        }

        String accessToken = jwtService.generateToken(user.getEmail());
        String refreshTokenStr = UUID.randomUUID().toString();

        long chosenExpiration = request.isRememberMe()
                ? refreshRememberExpiration
                : refreshExpiration;

        saveRefreshToken(user, refreshTokenStr, chosenExpiration);

        return new AuthResponse(
                user.getId(),
                user.getEmail(),
                accessToken,
                refreshTokenStr,
                user.getName()
        );
    }

    @Transactional
    public AuthResponse loginWithGoogle(GoogleLoginRequest request) {
        try {
            // Set up HTTP headers
            HttpHeaders headers = new HttpHeaders();
            headers.setBearerAuth(request.getIdToken());
            HttpEntity<String> entity = new HttpEntity<>("", headers);

            // Call Google auth
            ResponseEntity<Map> response = restTemplate.exchange(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    HttpMethod.GET,
                    entity,
                    Map.class
            );

            // Check response and token validity
            if (response.getStatusCode().is2xxSuccessful() && response.getBody() != null) {
                Map<String, Object> payload = response.getBody();

                String email = (String) payload.get("email");
                String name = (String) payload.get("name");

                // Find user, otherwise register him
                User user = userRepository.findByEmail(email).orElseGet(() -> {
                    // Random password since user will always log in via Google
                    String randomPassword = UUID.randomUUID().toString();
                    String hash = passwordEncoder.encode(randomPassword);
                    User newUser = new User(email, hash, name);
                    return userRepository.save(newUser);
                });

                // Generate tokens as for standard user
                String accessToken = jwtService.generateToken(user.getEmail());
                String refreshTokenStr = UUID.randomUUID().toString();

                saveRefreshToken(user, refreshTokenStr, refreshExpiration);

                return new AuthResponse(
                        user.getId(),
                        user.getEmail(),
                        accessToken,
                        refreshTokenStr,
                        user.getName()
                );
            } else {
                throw new UnauthorizedException(); // Token is invalid
            }
        } catch (Exception e) {
            throw new UnauthorizedException(); // Verification failed
        }
    }

    @Transactional
    public void logout(String refreshToken) {
        String hashedToken = AuthUtils.hashToken(refreshToken);

        refreshTokenRepository.findByToken(hashedToken)
                .ifPresent(refreshTokenRepository::delete);
    }

    private void saveRefreshToken(User user, String token, long expirationMs) {
        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(AuthUtils.hashToken(token))
                .expiryDate(Instant.now().plusMillis(expirationMs))
                .build();
        refreshTokenRepository.save(refreshToken);
    }
}