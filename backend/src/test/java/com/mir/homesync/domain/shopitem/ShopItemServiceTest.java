package com.mir.homesync.domain.shopitem;

import com.mir.homesync.domain.workspace.WorkspaceAccessGuard;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShopItemServiceTest {

    @Mock
    private ShopItemRepository shopItemRepository;

    @Mock
    private WorkspaceRepository workspaceRepository;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private ShopItemService shopItemService;

    @BeforeEach
    void setUp() {
        WorkspaceAccessGuard accessGuard = new WorkspaceAccessGuard(workspaceRepository);
        shopItemService = new ShopItemService(shopItemRepository, accessGuard, eventPublisher);
    }

    @Test
    void deleteItem_whenItemBelongsToAnotherWorkspace_throwsNotFoundAndDoesNotDelete() {
        UUID attackerId = UUID.randomUUID();
        UUID attackerWorkspaceId = UUID.randomUUID();
        UUID victimItemId = UUID.randomUUID();

        when(workspaceRepository.existsByIdAndMemberId(attackerWorkspaceId, attackerId)).thenReturn(true);
        when(shopItemRepository.findByIdAndWorkspaceId(victimItemId, attackerWorkspaceId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> shopItemService.deleteItem(attackerWorkspaceId, victimItemId, attackerId))
                .isInstanceOf(NotFoundException.class);

        verify(shopItemRepository, never()).delete(any());
        verify(eventPublisher, never()).publishEvent(any());
    }

    @Test
    void deleteItem_whenCallerIsNotMember_throwsForbidden() {
        UUID strangerId = UUID.randomUUID();
        UUID workspaceId = UUID.randomUUID();
        UUID itemId = UUID.randomUUID();

        when(workspaceRepository.existsByIdAndMemberId(workspaceId, strangerId)).thenReturn(false);

        assertThatThrownBy(() -> shopItemService.deleteItem(workspaceId, itemId, strangerId))
                .isInstanceOf(ForbiddenException.class);

        verify(shopItemRepository, never()).findByIdAndWorkspaceId(any(), any());
    }
}
