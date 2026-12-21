package com.mir.homesync.auth;

import com.mir.homesync.config.RateLimitProperties;
import io.github.bucket4j.Bucket;
import io.github.bucket4j.ConsumptionProbe;
import org.springframework.stereotype.Service;

import java.time.Duration;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicLong;

/**
 * In-memory per-client token bucket rate limiter backed by Bucket4j.
 * Evicts stale buckets when the map exceeds {@code maxBuckets} to bound memory usage.
 */
@Service
public class RateLimitService {

    public enum Tier {
        AUTH,
        SENSITIVE
    }

    public record RateLimitResult(boolean allowed, long remainingTokens, long retryAfterSeconds) {
    }

    private record BucketEntry(Bucket bucket, AtomicLong lastAccessNanos) {
        void touch(long nowNanos) {
            lastAccessNanos.set(nowNanos);
        }
    }

    private static final long STALE_BUCKET_NANOS = TimeUnit.MINUTES.toNanos(10);

    private final RateLimitProperties properties;
    private final ConcurrentHashMap<String, BucketEntry> buckets = new ConcurrentHashMap<>();

    public RateLimitService(RateLimitProperties properties) {
        this.properties = properties;
    }

    public RateLimitResult tryConsume(String clientKey, Tier tier) {
        long now = System.nanoTime();
        evictIfNeeded(now);

        String bucketKey = tier.name() + ":" + clientKey;
        BucketEntry entry = buckets.computeIfAbsent(bucketKey, ignored ->
                new BucketEntry(createBucket(tier), new AtomicLong(now))
        );
        entry.touch(now);

        ConsumptionProbe probe = entry.bucket().tryConsumeAndReturnRemaining(1);
        if (probe.isConsumed()) {
            return new RateLimitResult(true, probe.getRemainingTokens(), 0);
        }

        long waitSeconds = Math.max(1L, TimeUnit.NANOSECONDS.toSeconds(probe.getNanosToWaitForRefill()) + 1L);
        return new RateLimitResult(false, 0, waitSeconds);
    }

    public void clear() {
        buckets.clear();
    }

    int activeBucketCount() {
        return buckets.size();
    }

    private Bucket createBucket(Tier tier) {
        int requestsPerMinute = tier == Tier.SENSITIVE
                ? properties.getSensitiveRequestsPerMinute()
                : properties.getAuthRequestsPerMinute();

        return Bucket.builder()
                .addLimit(limit -> limit
                        .capacity(requestsPerMinute)
                        .refillGreedy(requestsPerMinute, Duration.ofMinutes(1)))
                .build();
    }

    private void evictIfNeeded(long nowNanos) {
        int maxBuckets = properties.getMaxBuckets();
        if (buckets.size() < maxBuckets) {
            return;
        }
        // First prune idle entries older than 10 minutes; if still full (e.g. random-IP flood), clear to cap RAM
        buckets.entrySet().removeIf(e -> (nowNanos - e.getValue().lastAccessNanos().get()) > STALE_BUCKET_NANOS);
        if (buckets.size() >= maxBuckets) {
            buckets.clear();
        }
    }
}
