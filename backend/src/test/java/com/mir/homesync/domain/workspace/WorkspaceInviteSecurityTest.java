package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.group.WorkspaceGroupService;
import com.mir.homesync.domain.shopitem.ShopItemRepository;
import com.mir.homesync.domain.task.TaskRepository;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserService;
import com.mir.homesync.events.UserInvitedEvent;
import com.mir.homesync.utils.helpers.AuthUtils;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkspaceInviteSecurityTest {

    @Mock
    private WorkspaceRepository workspaceRepository;
    @Mock
    private UserService userService;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private ShopItemRepository shopItemRepository;
    @Mock
    private WorkspaceInviteRepository inviteRepository;
    @Mock
    private WorkspaceGroupService workspaceGroupService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private WorkspaceInviteService inviteService;
    private WorkspaceService workspaceService;

    @BeforeEach
    void setUp() {
        WorkspaceAccessGuard accessGuard = new WorkspaceAccessGuard(workspaceRepository);
        inviteService = new WorkspaceInviteService(inviteRepository, workspaceRepository, eventPublisher);
        workspaceService = new WorkspaceService(
                workspaceRepository,
                accessGuard,
                userService,
                taskRepository,
                shopItemRepository,
                inviteService,
                workspaceGroupService,
                eventPublisher
        );
    }

    @Test
    @SuppressWarnings("unchecked")
    void addMembers_forNewEmail_storesHashedTokenAndPublishesRawToken() {
        UUID workspaceId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        User owner = new User("owner@mail.com", "hash", "Owner");
        ReflectionTestUtils.setField(owner, "id", ownerId);
        Workspace workspace = new Workspace("Home", owner);
        ReflectionTestUtils.setField(workspace, "id", workspaceId);

        when(workspaceRepository.findByIdWithMembers(workspaceId)).thenReturn(Optional.of(workspace));
        when(userService.getUsersByEmails(List.of("newbie@mail.com"))).thenReturn(List.of());

        workspaceService.addMembers(workspaceId, List.of("  Newbie@Mail.com "), ownerId);

        ArgumentCaptor<List<WorkspaceInvite>> savedInvitesCaptor = ArgumentCaptor.forClass(List.class);
        verify(inviteRepository).saveAll(savedInvitesCaptor.capture());

        ArgumentCaptor<UserInvitedEvent> eventCaptor = ArgumentCaptor.forClass(UserInvitedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());

        String rawTokenInEvent = eventCaptor.getValue().getInviteToken();
        WorkspaceInvite savedInvite = savedInvitesCaptor.getValue().getFirst();

        assertThat(savedInvite.getEmail()).isEqualTo("newbie@mail.com");
        assertThat(savedInvite.getToken()).isNotEqualTo(rawTokenInEvent);
        assertThat(savedInvite.getToken()).isEqualTo(AuthUtils.hashToken(rawTokenInEvent));
    }

    @Test
    void verifyInviteToken_hashesRawTokenBeforeLookup() {
        User owner = new User("owner@mail.com", "hash", "Owner");
        Workspace workspace = new Workspace("Family", owner);
        String rawToken = "raw-invite-token";
        String hashedToken = AuthUtils.hashToken(rawToken);

        WorkspaceInvite invite = WorkspaceInvite.builder()
                .workspace(workspace)
                .email("guest@mail.com")
                .token(hashedToken)
                .expiresAt(Instant.now().plus(1, ChronoUnit.DAYS))
                .build();

        when(inviteRepository.findByToken(hashedToken)).thenReturn(Optional.of(invite));

        var response = inviteService.verifyInviteToken(rawToken);

        assertThat(response.getEmail()).isEqualTo("guest@mail.com");
        assertThat(response.getWorkspaceName()).isEqualTo("Family");
    }
}
