package com.mir.homesync.auth;

import com.mir.homesync.config.RateLimitProperties;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RateLimitServiceTest {

    private RateLimitProperties properties;
    private RateLimitService rateLimitService;

    @BeforeEach
    void setUp() {
        properties = new RateLimitProperties();
        properties.setAuthRequestsPerMinute(4);
        properties.setSensitiveRequestsPerMinute(2);
        properties.setMaxBuckets(3);
        rateLimitService = new RateLimitService(properties);
    }

    @Test
    void tryConsume_blocksAfterSensitiveLimitWithRetryAfter() {
        var first = rateLimitService.tryConsume("10.0.0.1", RateLimitService.Tier.SENSITIVE);
        var second = rateLimitService.tryConsume("10.0.0.1", RateLimitService.Tier.SENSITIVE);
        var third = rateLimitService.tryConsume("10.0.0.1", RateLimitService.Tier.SENSITIVE);

        assertThat(first.allowed()).isTrue();
        assertThat(first.remainingTokens()).isEqualTo(1);
        assertThat(second.allowed()).isTrue();
        assertThat(second.remainingTokens()).isEqualTo(0);
        assertThat(third.allowed()).isFalse();
        assertThat(third.retryAfterSeconds()).isGreaterThanOrEqualTo(1);
    }

    @Test
    void tryConsume_isolatesDifferentClientsAndTiers() {
        rateLimitService.tryConsume("10.0.0.1", RateLimitService.Tier.SENSITIVE);
        rateLimitService.tryConsume("10.0.0.1", RateLimitService.Tier.SENSITIVE);

        // Same IP on standard AUTH tier still has its own quota
        var authTierResult = rateLimitService.tryConsume("10.0.0.1", RateLimitService.Tier.AUTH);
        // Different IP on SENSITIVE tier still has its own quota
        var otherIpResult = rateLimitService.tryConsume("10.0.0.2", RateLimitService.Tier.SENSITIVE);

        assertThat(authTierResult.allowed()).isTrue();
        assertThat(otherIpResult.allowed()).isTrue();
    }

    @Test
    void tryConsume_evictsOldestEntriesWithoutWipingRecentBuckets() {
        rateLimitService.tryConsume("10.0.0.1", RateLimitService.Tier.AUTH);
        rateLimitService.tryConsume("10.0.0.2", RateLimitService.Tier.AUTH);
        // Exhaust recent bucket 10.0.0.3 on SENSITIVE tier
        rateLimitService.tryConsume("10.0.0.3", RateLimitService.Tier.SENSITIVE);
        rateLimitService.tryConsume("10.0.0.3", RateLimitService.Tier.SENSITIVE);
        assertThat(rateLimitService.activeBucketCount()).isEqualTo(3);

        // 4th distinct key triggers partial oldest eviction, preserving recent throttled bucket 10.0.0.3
        rateLimitService.tryConsume("10.0.0.4", RateLimitService.Tier.AUTH);
        assertThat(rateLimitService.activeBucketCount()).isLessThanOrEqualTo(3);
        assertThat(rateLimitService.tryConsume("10.0.0.3", RateLimitService.Tier.SENSITIVE).allowed()).isFalse();
    }
}
