package com.mir.homesync.config;

import lombok.Getter;
import lombok.Setter;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.stereotype.Component;

@Getter
@Setter
@Component
@ConfigurationProperties(prefix = "homesync.rate-limit")
public class RateLimitProperties {
    private boolean enabled = true;
    private boolean trustForwardedHeaders = false;
    private int authRequestsPerMinute = 20;
    private int sensitiveRequestsPerMinute = 5;
    private int maxBuckets = 10_000;
}
