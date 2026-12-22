package com.mir.homesync.auth;

import com.mir.homesync.utils.exceptions.UnauthorizedException;
import com.mir.homesync.utils.helpers.EmailNormalizer;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

@Component
public class GoogleOAuthClient implements OAuthUserInfoProvider {

    static final String TOKENINFO_URL = "https://oauth2.googleapis.com/tokeninfo";
    static final String USERINFO_URL = "https://www.googleapis.com/oauth2/v3/userinfo";
    private static final String MISSING_KEY_PLACEHOLDER = "missing-google-key";
    private static final ParameterizedTypeReference<Map<String, Object>> MAP_TYPE = new ParameterizedTypeReference<>() {};

    private final RestTemplate restTemplate;
    private final String expectedClientId;

    public GoogleOAuthClient(
            RestTemplate restTemplate,
            @Value("${homesync.google.client-id:missing-google-key}") String expectedClientId
    ) {
        this.restTemplate = restTemplate;
        this.expectedClientId = expectedClientId;
    }

    @Override
    public OAuthUserInfo verifyAndFetchUser(String accessToken) {
        if (accessToken == null || accessToken.isBlank()) {
            throw new UnauthorizedException();
        }
        if (expectedClientId == null || expectedClientId.isBlank() || MISSING_KEY_PLACEHOLDER.equals(expectedClientId)) {
            throw new UnauthorizedException();
        }

        try {
            // Verify token belongs to our Google OAuth client and email is verified before fetching profile
            verifyTokenAudienceAndEmail(accessToken);
            return fetchUserProfile(accessToken);
        } catch (RestClientException e) {
            throw new UnauthorizedException();
        }
    }

    private void verifyTokenAudienceAndEmail(String accessToken) {
        // Send access_token in POST form body to avoid leaking it in URL/access logs
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_FORM_URLENCODED);
        MultiValueMap<String, String> body = new LinkedMultiValueMap<>();
        body.add("access_token", accessToken);

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                TOKENINFO_URL,
                HttpMethod.POST,
                new HttpEntity<>(body, headers),
                MAP_TYPE
        );

        Map<String, Object> tokenInfo = response.getBody();
        if (!response.getStatusCode().is2xxSuccessful() || tokenInfo == null) {
            throw new UnauthorizedException();
        }

        String aud = asString(tokenInfo.get("aud"));
        String azp = asString(tokenInfo.get("azp"));
        if (!expectedClientId.equals(aud) && !expectedClientId.equals(azp)) {
            throw new UnauthorizedException();
        }

        if (!isEmailVerified(tokenInfo.get("email_verified"))) {
            throw new UnauthorizedException();
        }
    }

    private OAuthUserInfo fetchUserProfile(String accessToken) {
        HttpHeaders headers = new HttpHeaders();
        headers.setBearerAuth(accessToken);

        ResponseEntity<Map<String, Object>> response = restTemplate.exchange(
                USERINFO_URL,
                HttpMethod.GET,
                new HttpEntity<>(headers),
                MAP_TYPE
        );

        Map<String, Object> payload = response.getBody();
        if (!response.getStatusCode().is2xxSuccessful() || payload == null) {
            throw new UnauthorizedException();
        }

        if (payload.containsKey("email_verified") && !isEmailVerified(payload.get("email_verified"))) {
            throw new UnauthorizedException();
        }

        String email = EmailNormalizer.normalize(asString(payload.get("email")));
        if (email == null || email.isBlank()) {
            throw new UnauthorizedException();
        }

        String name = normalizeDisplayName(asString(payload.get("name")), email);

        return new OAuthUserInfo(email, name);
    }

    // Clamp Google display name to User.name @Length(min = 2, max = 50) so first-time OAuth signup never fails validation
    private String normalizeDisplayName(String rawName, String email) {
        String candidate = rawName != null ? rawName.trim() : "";
        if (candidate.length() < 2) {
            int atIndex = email.indexOf('@');
            candidate = atIndex > 0 ? email.substring(0, atIndex).trim() : email;
        }
        if (candidate.length() < 2) {
            candidate = "User";
        }
        if (candidate.length() > 50) {
            candidate = candidate.substring(0, 50).trim();
        }
        return candidate.length() < 2 ? "User" : candidate;
    }

    private boolean isEmailVerified(Object value) {
        return Boolean.TRUE.equals(value) || "true".equalsIgnoreCase(String.valueOf(value));
    }

    private String asString(Object value) {
        return value != null ? String.valueOf(value) : null;
    }
}
