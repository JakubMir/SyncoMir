package com.mir.homesync.domain.workspace;

import com.mir.homesync.domain.group.WorkspaceGroupService;
import com.mir.homesync.domain.shopitem.ShopItemRepository;
import com.mir.homesync.domain.task.TaskRepository;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserService;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkspaceServiceTest {

    @Mock
    private WorkspaceRepository workspaceRepository;
    @Mock
    private UserService userService;
    @Mock
    private TaskRepository taskRepository;
    @Mock
    private ShopItemRepository shopItemRepository;
    @Mock
    private WorkspaceInviteService inviteService;
    @Mock
    private WorkspaceGroupService workspaceGroupService;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private WorkspaceService workspaceService;

    @BeforeEach
    void setUp() {
        WorkspaceAccessGuard accessGuard = new WorkspaceAccessGuard(workspaceRepository);
        workspaceService = new WorkspaceService(workspaceRepository, accessGuard, userService, taskRepository, shopItemRepository, inviteService, workspaceGroupService, eventPublisher);
    }

    @Test
    void removeMembers_whenNonMemberTriesToRemoveSelf_throwsForbidden() {
        UUID workspaceId = UUID.randomUUID();
        User owner = new User("owner@mail.com", "hash", "Owner");
        ReflectionTestUtils.setField(owner, "id", UUID.randomUUID());

        User outsider = new User("outsider@mail.com", "hash", "Outsider");
        ReflectionTestUtils.setField(outsider, "id", UUID.randomUUID());

        Workspace workspace = new Workspace("Private WS", owner);
        ReflectionTestUtils.setField(workspace, "id", workspaceId);

        when(workspaceRepository.findByIdWithMembers(workspaceId)).thenReturn(Optional.of(workspace));

        assertThatThrownBy(() -> workspaceService.removeMembers(workspaceId, List.of("outsider@mail.com"), outsider))
                .isInstanceOf(ForbiddenException.class);

        verify(workspaceRepository, never()).save(any());
        verify(eventPublisher, never()).publishEvent(any());
    }

    @Test
    void removeMembers_whenDuplicateEmailsProvided_succeedsWithoutNotFound() {
        UUID workspaceId = UUID.randomUUID();
        User owner = new User("owner@mail.com", "hash", "Owner");
        ReflectionTestUtils.setField(owner, "id", UUID.randomUUID());

        User member = new User("member@mail.com", "hash", "Member");
        ReflectionTestUtils.setField(member, "id", UUID.randomUUID());

        Workspace workspace = new Workspace("Home WS", owner);
        workspace.addMember(member);
        ReflectionTestUtils.setField(workspace, "id", workspaceId);

        when(workspaceRepository.findByIdWithMembers(workspaceId)).thenReturn(Optional.of(workspace));

        workspaceService.removeMembers(workspaceId, List.of("member@mail.com", "member@mail.com"), owner);

        verify(workspaceRepository).save(workspace);
    }

    @Test
    void removeMembers_whenEmailIsNotAMember_doesNotEnumerateOrBroadcastSse() {
        UUID workspaceId = UUID.randomUUID();
        User owner = new User("owner@mail.com", "hash", "Owner");
        ReflectionTestUtils.setField(owner, "id", UUID.randomUUID());

        Workspace workspace = new Workspace("Home WS", owner);
        ReflectionTestUtils.setField(workspace, "id", workspaceId);

        when(workspaceRepository.findByIdWithMembers(workspaceId)).thenReturn(Optional.of(workspace));

        workspaceService.removeMembers(workspaceId, List.of("stranger@mail.com"), owner);

        verify(workspaceRepository, never()).save(any());
        verify(eventPublisher, never()).publishEvent(any());
    }

    @Test
    void changeOwner_whenCallerIsNotOwner_throwsForbidden() {
        UUID workspaceId = UUID.randomUUID();
        User owner = new User("owner@mail.com", "hash", "Owner");
        ReflectionTestUtils.setField(owner, "id", UUID.randomUUID());

        User member = new User("member@mail.com", "hash", "Member");
        UUID memberId = UUID.randomUUID();
        ReflectionTestUtils.setField(member, "id", memberId);

        Workspace workspace = new Workspace("Home WS", owner);
        workspace.addMember(member);
        ReflectionTestUtils.setField(workspace, "id", workspaceId);

        when(workspaceRepository.findByIdWithMembers(workspaceId)).thenReturn(Optional.of(workspace));

        assertThatThrownBy(() -> workspaceService.changeOwner(workspaceId, memberId, memberId))
                .isInstanceOf(ForbiddenException.class);
    }
}
