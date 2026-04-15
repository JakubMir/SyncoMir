package com.mir.homesync.auth;

import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;

@Slf4j
@Service
public class TokenCleanupService {

    private final PasswordResetTokenRepository resetTokenRepository;
    private final RefreshTokenRepository refreshTokenRepository;

    public TokenCleanupService(PasswordResetTokenRepository resetTokenRepository, RefreshTokenRepository refreshTokenRepository) {
        this.resetTokenRepository = resetTokenRepository;
        this.refreshTokenRepository = refreshTokenRepository;
    }


    @Scheduled(cron = "0 0 3 * * *", zone = "UTC")
    @Transactional
    public void cleanUpZombieTokens() {

        Instant now = Instant.now();

        int deletedPasswordTokens = resetTokenRepository.deleteAllExpiredSince(now);
        int deletedRefreshTokens = refreshTokenRepository.deleteAllExpiredSince(now);

        if (deletedPasswordTokens > 0 || deletedRefreshTokens > 0) {
            log.info("Cleanup finished. Deleted: {} password tokens, {} refresh tokens.",
                    deletedPasswordTokens, deletedRefreshTokens);
        } else {
            log.debug("Cleanup finished. No expired tokens found.");
        }
    }
}