package com.mir.homesync.listeners;

import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.domain.workspace.WorkspaceSseService;
import com.mir.homesync.events.group.WorkspaceGroupChangedEvent;
import com.mir.homesync.events.meal.RecipeDeletedEvent;
import com.mir.homesync.events.workspace.WorkspaceDeletedEvent;
import com.mir.homesync.events.workspace.WorkspaceMembersRemovedEvent;
import com.mir.homesync.events.workspace.WorkspaceOwnerChangedEvent;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SseNotificationListenerTest {

    @Mock
    private WorkspaceSseService sseService;
    @Mock
    private WorkspaceRepository workspaceRepository;

    private SseNotificationListener listener;

    @BeforeEach
    void setUp() {
        listener = new SseNotificationListener(sseService, workspaceRepository);
    }

    @Test
    void handleWorkspaceSseEvent_standardSingleWorkspaceEvent_broadcastsToMembers() {
        UUID wsId = UUID.randomUUID();
        UUID ownerId = UUID.randomUUID();
        User owner = new User("owner@mail.com", "hash", "Owner");
        ReflectionTestUtils.setField(owner, "id", ownerId);
        Workspace ws = new Workspace("Home", owner);
        ReflectionTestUtils.setField(ws, "id", wsId);

        when(workspaceRepository.findByIdWithMembers(wsId)).thenReturn(Optional.of(ws));

        UUID newOwnerId = UUID.randomUUID();
        listener.handleWorkspaceSseEvent(new WorkspaceOwnerChangedEvent(this, wsId, newOwnerId));

        verify(sseService).sendFatEventToUsers(List.of(ownerId), wsId, "WORKSPACE_OWNER_CHANGED", newOwnerId);
    }

    @Test
    void handleWorkspaceSseEvent_deletedWorkspace_usesExplicitRecipientsWithoutQueryingRepo() {
        UUID wsId = UUID.randomUUID();
        List<UUID> memberIds = List.of(UUID.randomUUID(), UUID.randomUUID());

        listener.handleWorkspaceSseEvent(new WorkspaceDeletedEvent(this, wsId, memberIds));

        verifyNoInteractions(workspaceRepository);
        verify(sseService).sendFatEventToUsers(memberIds, wsId, "WORKSPACE_DELETED", wsId);
    }

    @Test
    void handleWorkspaceSseEvent_membersRemoved_notifiesBothRemainingAndRemovedMembers() {
        UUID wsId = UUID.randomUUID();
        UUID remainingId = UUID.randomUUID();
        UUID removedId = UUID.randomUUID();

        User remaining = new User("owner@mail.com", "hash", "Owner");
        ReflectionTestUtils.setField(remaining, "id", remainingId);
        Workspace ws = new Workspace("Home", remaining);
        ReflectionTestUtils.setField(ws, "id", wsId);

        when(workspaceRepository.findByIdWithMembers(wsId)).thenReturn(Optional.of(ws));

        listener.handleWorkspaceSseEvent(new WorkspaceMembersRemovedEvent(this, wsId, List.of(removedId)));

        verify(sseService).sendFatEventToUsers(
                List.of(remainingId, removedId),
                wsId,
                "MEMBERS_REMOVED",
                List.of(removedId)
        );
    }

    @Test
    void handleWorkspaceSseEvent_multiWorkspaceEvent_broadcastsToEachTargetWorkspace() {
        UUID ws1 = UUID.randomUUID();
        UUID ws2 = UUID.randomUUID();
        UUID recipeId = UUID.randomUUID();

        UUID u1Id = UUID.randomUUID();
        User u1 = new User("u1@mail.com", "hash", "U1");
        ReflectionTestUtils.setField(u1, "id", u1Id);
        Workspace w1 = new Workspace("W1", u1);

        UUID u2Id = UUID.randomUUID();
        User u2 = new User("u2@mail.com", "hash", "U2");
        ReflectionTestUtils.setField(u2, "id", u2Id);
        Workspace w2 = new Workspace("W2", u2);

        when(workspaceRepository.findByIdWithMembers(ws1)).thenReturn(Optional.of(w1));
        when(workspaceRepository.findByIdWithMembers(ws2)).thenReturn(Optional.of(w2));

        listener.handleWorkspaceSseEvent(new RecipeDeletedEvent(this, List.of(ws1, ws2), recipeId));

        verify(sseService).sendFatEventToUsers(List.of(u1Id), ws1, "RECIPE_DELETED", recipeId);
        verify(sseService).sendFatEventToUsers(List.of(u2Id), ws2, "RECIPE_DELETED", recipeId);
    }

    @Test
    void handleWorkspaceSseEvent_userScopedGroupEvent_deliversWithNullWorkspaceId() {
        UUID groupId = UUID.randomUUID();
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();

        WorkspaceGroupChangedEvent event = new WorkspaceGroupChangedEvent(this, groupId, "CREATED", List.of(u1, u2));
        listener.handleWorkspaceSseEvent(event);

        verifyNoInteractions(workspaceRepository);
        verify(sseService).sendFatEventToUsers(List.of(u1, u2), null, "GROUPS_CHANGED", event.getPayload());
    }
}
