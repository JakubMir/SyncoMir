package com.mir.homesync.auth;

import com.mir.homesync.domain.workspace.WorkspaceInviteRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class TokenCleanupServiceTest {

    @Mock
    private PasswordResetTokenRepository resetTokenRepository;
    @Mock
    private RefreshTokenRepository refreshTokenRepository;
    @Mock
    private WorkspaceInviteRepository inviteRepository;

    @Test
    void cleanUpZombieTokens_deletesExpiredPasswordRefreshAndWorkspaceInviteTokens() {
        when(resetTokenRepository.deleteAllExpiredSince(any(Instant.class))).thenReturn(1);
        when(refreshTokenRepository.deleteAllExpiredSince(any(Instant.class))).thenReturn(2);
        when(inviteRepository.deleteAllExpiredSince(any(Instant.class))).thenReturn(3);

        TokenCleanupService service = new TokenCleanupService(resetTokenRepository, refreshTokenRepository, inviteRepository);
        service.cleanUpZombieTokens();

        verify(resetTokenRepository).deleteAllExpiredSince(any(Instant.class));
        verify(refreshTokenRepository).deleteAllExpiredSince(any(Instant.class));
        verify(inviteRepository).deleteAllExpiredSince(any(Instant.class));
    }
}
