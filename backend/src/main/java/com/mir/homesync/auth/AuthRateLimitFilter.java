package com.mir.homesync.auth;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.mir.homesync.config.RateLimitProperties;
import com.mir.homesync.utils.exceptions.ApiErrorResponse;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.util.Set;

/**
 * Applies per-IP rate limits to unauthenticated auth endpoints to mitigate
 * brute-force login attempts and account/email-reset abuse.
 */
@Component
public class AuthRateLimitFilter extends OncePerRequestFilter {

    private static final Set<String> SENSITIVE_POST_PATHS = Set.of(
            "/auth/register",
            "/auth/forgot-password",
            "/auth/reset-password"
    );

    private static final Set<String> AUTH_POST_PATHS = Set.of(
            "/auth/login",
            "/auth/google",
            "/auth/refresh"
    );

    private final RateLimitProperties properties;
    private final RateLimitService rateLimitService;
    private final ObjectMapper objectMapper;

    public AuthRateLimitFilter(
            RateLimitProperties properties,
            RateLimitService rateLimitService,
            ObjectMapper objectMapper
    ) {
        this.properties = properties;
        this.rateLimitService = rateLimitService;
        this.objectMapper = objectMapper;
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain filterChain
    ) throws ServletException, IOException {
        if (!properties.isEnabled() || !HttpMethod.POST.matches(request.getMethod())) {
            filterChain.doFilter(request, response);
            return;
        }

        RateLimitService.Tier tier = resolveTier(request.getServletPath());
        if (tier == null) {
            filterChain.doFilter(request, response);
            return;
        }

        String clientIp = resolveClientIp(request);
        RateLimitService.RateLimitResult result = rateLimitService.tryConsume(clientIp, tier);

        if (result.allowed()) {
            response.setHeader("X-Rate-Limit-Remaining", String.valueOf(result.remainingTokens()));
            filterChain.doFilter(request, response);
            return;
        }

        response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
        response.setContentType(MediaType.APPLICATION_JSON_VALUE);
        response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(result.retryAfterSeconds()));

        ApiErrorResponse errorBody = ApiErrorResponse.of(
                HttpStatus.TOO_MANY_REQUESTS.value(),
                HttpStatus.TOO_MANY_REQUESTS.getReasonPhrase(),
                "Too many requests. Please try again later."
        );
        objectMapper.writeValue(response.getWriter(), errorBody);
    }

    private RateLimitService.Tier resolveTier(String servletPath) {
        if (SENSITIVE_POST_PATHS.contains(servletPath)) {
            return RateLimitService.Tier.SENSITIVE;
        }
        if (AUTH_POST_PATHS.contains(servletPath)) {
            return RateLimitService.Tier.AUTH;
        }
        return null;
    }

    private String resolveClientIp(HttpServletRequest request) {
        // Trust proxy headers only when explicitly enabled behind a trusted reverse proxy (e.g. Caddy)
        if (properties.isTrustForwardedHeaders()) {
            // Prefer X-Real-IP set directly from the client socket by Caddy over spoofable leftmost X-Forwarded-For
            String realIp = request.getHeader("X-Real-IP");
            if (realIp != null && !realIp.isBlank()) {
                return realIp.trim();
            }
            String forwardedFor = request.getHeader("X-Forwarded-For");
            if (forwardedFor != null && !forwardedFor.isBlank()) {
                return forwardedFor.split(",")[0].trim();
            }
        }
        return request.getRemoteAddr() != null ? request.getRemoteAddr() : "unknown";
    }
}
