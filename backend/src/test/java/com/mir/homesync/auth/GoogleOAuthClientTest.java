package com.mir.homesync.auth;

import com.mir.homesync.utils.exceptions.UnauthorizedException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.ParameterizedTypeReference;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class GoogleOAuthClientTest {

    private static final String EXPECTED_CLIENT_ID = "homesync-client-id.apps.googleusercontent.com";

    @Mock
    private RestTemplate restTemplate;

    private GoogleOAuthClient client;

    @BeforeEach
    void setUp() {
        client = new GoogleOAuthClient(restTemplate, EXPECTED_CLIENT_ID);
    }

    @Test
    @SuppressWarnings("unchecked")
    void verifyAndFetchUser_whenAudienceMatchesAndEmailVerified_returnsNormalizedUserInfo() {
        when(restTemplate.exchange(
                eq(GoogleOAuthClient.TOKENINFO_URL),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "aud", EXPECTED_CLIENT_ID,
                "email_verified", "true"
        ), HttpStatus.OK));

        when(restTemplate.exchange(
                eq(GoogleOAuthClient.USERINFO_URL),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "email", "  Alice@Gmail.com ",
                "name", "Alice",
                "email_verified", true
        ), HttpStatus.OK));

        OAuthUserInfoProvider.OAuthUserInfo result = client.verifyAndFetchUser("valid-access-token");

        assertThat(result.email()).isEqualTo("alice@gmail.com");
        assertThat(result.name()).isEqualTo("Alice");
    }

    @Test
    @SuppressWarnings("unchecked")
    void verifyAndFetchUser_whenAudienceBelongsToDifferentApp_throwsUnauthorized() {
        when(restTemplate.exchange(
                eq(GoogleOAuthClient.TOKENINFO_URL),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "aud", "attacker-other-app.apps.googleusercontent.com",
                "azp", "attacker-other-app.apps.googleusercontent.com",
                "email_verified", "true"
        ), HttpStatus.OK));

        assertThatThrownBy(() -> client.verifyAndFetchUser("stolen-foreign-token"))
                .isInstanceOf(UnauthorizedException.class);

        verify(restTemplate, never()).exchange(
                eq(GoogleOAuthClient.USERINFO_URL),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        );
    }

    @Test
    @SuppressWarnings("unchecked")
    void verifyAndFetchUser_whenEmailNotVerified_throwsUnauthorized() {
        when(restTemplate.exchange(
                eq(GoogleOAuthClient.TOKENINFO_URL),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "aud", EXPECTED_CLIENT_ID,
                "email_verified", "false"
        ), HttpStatus.OK));

        assertThatThrownBy(() -> client.verifyAndFetchUser("unverified-email-token"))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    @SuppressWarnings("unchecked")
    void verifyAndFetchUser_whenGoogleApiFails_throwsUnauthorized() {
        when(restTemplate.exchange(
                eq(GoogleOAuthClient.TOKENINFO_URL),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenThrow(new RestClientException("Timeout"));

        assertThatThrownBy(() -> client.verifyAndFetchUser("any-token"))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void verifyAndFetchUser_whenClientIdNotConfigured_throwsUnauthorized() {
        GoogleOAuthClient unconfiguredClient = new GoogleOAuthClient(restTemplate, "missing-google-key");

        assertThatThrownBy(() -> unconfiguredClient.verifyAndFetchUser("any-token"))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    @SuppressWarnings("unchecked")
    void verifyAndFetchUser_whenDisplayNameExceeds50Chars_truncatesTo50Chars() {
        when(restTemplate.exchange(
                eq(GoogleOAuthClient.TOKENINFO_URL),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "aud", EXPECTED_CLIENT_ID,
                "email_verified", "true"
        ), HttpStatus.OK));

        String longName = "A".repeat(75);
        when(restTemplate.exchange(
                eq(GoogleOAuthClient.USERINFO_URL),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "email", "longname@gmail.com",
                "name", longName,
                "email_verified", true
        ), HttpStatus.OK));

        OAuthUserInfoProvider.OAuthUserInfo result = client.verifyAndFetchUser("valid-token");

        assertThat(result.name()).hasSize(50);
    }

    @Test
    @SuppressWarnings("unchecked")
    void verifyAndFetchUser_whenDisplayNameTooShort_fallsBackToValidName() {
        when(restTemplate.exchange(
                eq(GoogleOAuthClient.TOKENINFO_URL),
                eq(HttpMethod.POST),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "aud", EXPECTED_CLIENT_ID,
                "email_verified", "true"
        ), HttpStatus.OK));

        when(restTemplate.exchange(
                eq(GoogleOAuthClient.USERINFO_URL),
                eq(HttpMethod.GET),
                any(HttpEntity.class),
                any(ParameterizedTypeReference.class)
        )).thenReturn(new ResponseEntity<>(Map.of(
                "email", "x@gmail.com",
                "name", "X",
                "email_verified", true
        ), HttpStatus.OK));

        OAuthUserInfoProvider.OAuthUserInfo result = client.verifyAndFetchUser("valid-token");

        assertThat(result.name()).isEqualTo("User");
    }
}
