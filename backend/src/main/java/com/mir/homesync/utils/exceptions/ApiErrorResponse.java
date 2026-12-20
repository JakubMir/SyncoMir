package com.mir.homesync.utils.exceptions;

import java.time.Instant;
import java.util.Map;

public record ApiErrorResponse(
        int status,
        String error,
        String message,
        Map<String, String> fieldErrors,
        Instant timestamp
) {
    public static ApiErrorResponse of(int status, String error, String message) {
        return new ApiErrorResponse(status, error, message, null, Instant.now());
    }

    public static ApiErrorResponse withFieldErrors(int status, String error, String message, Map<String, String> fieldErrors) {
        return new ApiErrorResponse(status, error, message, fieldErrors, Instant.now());
    }
}
