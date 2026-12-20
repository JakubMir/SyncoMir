package com.mir.homesync.utils.helpers;

import java.util.List;
import java.util.Locale;

public final class EmailNormalizer {
    private EmailNormalizer() {}

    public static String normalize(String email) {
        if (email == null) {
            return null;
        }
        return email.trim().toLowerCase(Locale.ROOT);
    }

    public static List<String> normalizeDistinct(List<String> emails) {
        if (emails == null) {
            return List.of();
        }
        return emails.stream()
                .map(EmailNormalizer::normalize)
                .filter(e -> e != null && !e.isBlank())
                .distinct()
                .toList();
    }
}
