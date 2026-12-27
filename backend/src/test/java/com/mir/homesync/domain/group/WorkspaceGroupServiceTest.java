package com.mir.homesync.domain.group;

import com.mir.homesync.domain.group.dto.WorkspaceGroupRequest;
import com.mir.homesync.domain.group.dto.WorkspaceGroupResponse;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.events.group.WorkspaceGroupChangedEvent;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class WorkspaceGroupServiceTest {

    @Mock
    private WorkspaceGroupRepository groupRepository;
    @Mock
    private WorkspaceRepository workspaceRepository;
    @Mock
    private UserRepository userRepository;
    @Mock
    private ApplicationEventPublisher eventPublisher;

    private WorkspaceGroupService service;

    private User owner;
    private User partner;
    private User mom;
    private Workspace ws1;
    private Workspace ws2;
    private Workspace ws3;

    @BeforeEach
    void setUp() {
        service = new WorkspaceGroupService(groupRepository, workspaceRepository, userRepository, eventPublisher);

        owner = createUser("owner@mail.com", "Owner");
        partner = createUser("partner@mail.com", "Partner");
        mom = createUser("mom@mail.com", "Mom");

        ws1 = createWorkspace("Byt", owner, Set.of(owner, partner, mom), Instant.parse("2026-01-03T10:00:00Z"));
        ws2 = createWorkspace("Chata", owner, Set.of(owner, partner), Instant.parse("2026-01-02T10:00:00Z"));
        ws3 = createWorkspace("Prace", owner, Set.of(owner), Instant.parse("2026-01-01T10:00:00Z"));
    }

    @Test
    void createGroup_rejectsDuplicateWorkspaceIdsLeavingFewerThanTwo() {
        WorkspaceGroupRequest request = new WorkspaceGroupRequest("Dup", "HOUSE", "BLUE", false, List.of(ws1.getId(), ws1.getId()));

        assertThatThrownBy(() -> service.createGroup(request, owner.getId()))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void createGroup_rejectsMoreThanTenDistinctWorkspaces() {
        List<UUID> elevenIds = new ArrayList<>();
        for (int i = 0; i < 11; i++) {
            elevenIds.add(UUID.randomUUID());
        }
        WorkspaceGroupRequest request = new WorkspaceGroupRequest("TooMany", "HOUSE", "BLUE", false, elevenIds);

        assertThatThrownBy(() -> service.createGroup(request, owner.getId()))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void createGroup_rejectsWhenUserAlreadyOwnsTwentyGroups() {
        when(groupRepository.countByOwner_Id(owner.getId())).thenReturn(20L);
        WorkspaceGroupRequest request = new WorkspaceGroupRequest("21st", "HOUSE", "BLUE", false, List.of(ws1.getId(), ws2.getId()));

        assertThatThrownBy(() -> service.createGroup(request, owner.getId()))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void createGroup_rejectsWhenCallerIsNotMemberOfAllWorkspaces() {
        when(groupRepository.countByOwner_Id(partner.getId())).thenReturn(0L);
        when(userRepository.findById(partner.getId())).thenReturn(Optional.of(partner));
        when(workspaceRepository.findAllByMembers_IdOrderByCreatedAtDesc(partner.getId())).thenReturn(List.of(ws1, ws2));

        WorkspaceGroupRequest request = new WorkspaceGroupRequest("Leak", "HOUSE", "BLUE", false, List.of(ws1.getId(), ws3.getId()));

        assertThatThrownBy(() -> service.createGroup(request, partner.getId()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void createGroup_savesGroupAndPublishesSseToCommonMembersWhenShared() {
        when(groupRepository.countByOwner_Id(owner.getId())).thenReturn(0L);
        when(userRepository.findById(owner.getId())).thenReturn(Optional.of(owner));
        when(workspaceRepository.findAllByMembers_IdOrderByCreatedAtDesc(owner.getId())).thenReturn(List.of(ws1, ws2, ws3));
        when(groupRepository.save(any(WorkspaceGroup.class))).thenAnswer(inv -> {
            WorkspaceGroup g = inv.getArgument(0);
            g.setId(UUID.randomUUID());
            g.setCreatedAt(Instant.now());
            return g;
        });

        WorkspaceGroupRequest request = new WorkspaceGroupRequest("Domacnosti", "HOUSE", "BLUE", true, List.of(ws1.getId(), ws2.getId()));
        WorkspaceGroupResponse response = service.createGroup(request, owner.getId());

        assertThat(response.getName()).isEqualTo("Domacnosti");
        assertThat(response.isShared()).isTrue();
        assertThat(response.getWorkspaces()).extracting("id").containsExactly(ws1.getId(), ws2.getId());

        ArgumentCaptor<WorkspaceGroupChangedEvent> eventCaptor = ArgumentCaptor.forClass(WorkspaceGroupChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        WorkspaceGroupChangedEvent event = eventCaptor.getValue();
        assertThat(event.getAction()).isEqualTo("CREATED");
        // mom is only in ws1 (1 workspace < 2) and must NOT receive private groupId SSE events
        assertThat(event.getExplicitRecipientIds()).containsExactlyInAnyOrder(owner.getId(), partner.getId());
    }

    @Test
    void createGroup_publishesSseOnlyToOwnerWhenPrivate() {
        when(groupRepository.countByOwner_Id(owner.getId())).thenReturn(0L);
        when(userRepository.findById(owner.getId())).thenReturn(Optional.of(owner));
        when(workspaceRepository.findAllByMembers_IdOrderByCreatedAtDesc(owner.getId())).thenReturn(List.of(ws1, ws2));
        when(groupRepository.save(any(WorkspaceGroup.class))).thenAnswer(inv -> {
            WorkspaceGroup g = inv.getArgument(0);
            g.setId(UUID.randomUUID());
            g.setCreatedAt(Instant.now());
            return g;
        });

        WorkspaceGroupRequest request = new WorkspaceGroupRequest("Private", "HOUSE", "BLUE", false, List.of(ws1.getId(), ws2.getId()));
        service.createGroup(request, owner.getId());

        ArgumentCaptor<WorkspaceGroupChangedEvent> eventCaptor = ArgumentCaptor.forClass(WorkspaceGroupChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getExplicitRecipientIds()).containsExactly(owner.getId());
    }

    @Test
    void getVisibleGroup_filtersWorkspacesToCallerMembershipsOnly() {
        WorkspaceGroup group = createGroup(owner, true, Set.of(ws1, ws2, ws3));
        when(groupRepository.findByIdWithWorkspaces(group.getId())).thenReturn(Optional.of(group));

        WorkspaceGroupResponse response = service.getVisibleGroup(group.getId(), partner.getId());

        assertThat(response.getWorkspaces()).extracting("id").containsExactly(ws1.getId(), ws2.getId());
    }

    @Test
    void getVisibleGroup_throwsForbiddenWhenSharedGroupHasFewerThanTwoAccessibleWorkspaces() {
        WorkspaceGroup group = createGroup(owner, true, Set.of(ws1, ws2, ws3));
        when(groupRepository.findByIdWithWorkspaces(group.getId())).thenReturn(Optional.of(group));

        assertThatThrownBy(() -> service.getVisibleGroup(group.getId(), mom.getId()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void getVisibleGroup_throwsForbiddenWhenGroupMissing() {
        UUID missingId = UUID.randomUUID();
        when(groupRepository.findByIdWithWorkspaces(missingId)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getVisibleGroup(missingId, owner.getId()))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void getVisibleGroup_allowsOwnerToSeeDegradedGroupWithOneWorkspace() {
        WorkspaceGroup degraded = createGroup(owner, true, Set.of(ws1));
        when(groupRepository.findByIdWithWorkspaces(degraded.getId())).thenReturn(Optional.of(degraded));

        WorkspaceGroupResponse response = service.getVisibleGroup(degraded.getId(), owner.getId());

        assertThat(response.getWorkspaces()).extracting("id").containsExactly(ws1.getId());
    }

    @Test
    void updateGroup_throwsForbiddenForNonOwnerAndNotFoundWhenMissing() {
        WorkspaceGroup group = createGroup(owner, true, Set.of(ws1, ws2));
        WorkspaceGroupRequest request = new WorkspaceGroupRequest("Renamed", "HOUSE", "BLUE", true, List.of(ws1.getId(), ws2.getId()));

        when(groupRepository.findByIdWithWorkspaces(group.getId())).thenReturn(Optional.of(group));
        assertThatThrownBy(() -> service.updateGroup(group.getId(), request, partner.getId()))
                .isInstanceOf(ForbiddenException.class);

        UUID missingId = UUID.randomUUID();
        when(groupRepository.findByIdWithWorkspaces(missingId)).thenReturn(Optional.empty());
        assertThatThrownBy(() -> service.updateGroup(missingId, request, owner.getId()))
                .isInstanceOf(NotFoundException.class);
    }

    @Test
    void deleteGroup_throwsForbiddenForNonOwnerAndPublishesDeletedSseToFormerSharedMembers() {
        WorkspaceGroup group = createGroup(owner, true, Set.of(ws1, ws2));
        when(groupRepository.findByIdWithWorkspaces(group.getId())).thenReturn(Optional.of(group));

        assertThatThrownBy(() -> service.deleteGroup(group.getId(), partner.getId()))
                .isInstanceOf(ForbiddenException.class);

        service.deleteGroup(group.getId(), owner.getId());

        verify(groupRepository).delete(group);
        ArgumentCaptor<WorkspaceGroupChangedEvent> eventCaptor = ArgumentCaptor.forClass(WorkspaceGroupChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getAction()).isEqualTo("DELETED");
        assertThat(eventCaptor.getValue().getExplicitRecipientIds()).containsExactlyInAnyOrder(owner.getId(), partner.getId());
    }

    @Test
    void updateGroup_whenSharedTurnedOff_notifiesFormerSharedMembersToo() {
        WorkspaceGroup group = createGroup(owner, true, Set.of(ws1, ws2));
        when(groupRepository.findByIdWithWorkspaces(group.getId())).thenReturn(Optional.of(group));
        when(workspaceRepository.findAllByMembers_IdOrderByCreatedAtDesc(owner.getId())).thenReturn(List.of(ws1, ws2, ws3));
        when(groupRepository.save(any(WorkspaceGroup.class))).thenAnswer(inv -> inv.getArgument(0));

        WorkspaceGroupRequest request = new WorkspaceGroupRequest("Now Private", "HOUSE", "BLUE", false, List.of(ws1.getId(), ws3.getId()));
        service.updateGroup(group.getId(), request, owner.getId());

        ArgumentCaptor<WorkspaceGroupChangedEvent> eventCaptor = ArgumentCaptor.forClass(WorkspaceGroupChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getAction()).isEqualTo("UPDATED");
        assertThat(eventCaptor.getValue().getExplicitRecipientIds()).containsExactlyInAnyOrder(owner.getId(), partner.getId());
    }

    @Test
    void pruneWorkspaceForRemovedUsers_prunesJoinRowsAndNotifiesEligibleMembers() {
        WorkspaceGroup group = createGroup(partner, true, Set.of(ws1, ws2));
        when(groupRepository.findAllByWorkspaceId(ws1.getId()))
                .thenReturn(List.of(group));

        service.pruneWorkspaceForRemovedUsers(ws1.getId(), List.of(partner.getId()));

        verify(groupRepository).removeWorkspaceFromGroupsOwnedByUsers(ws1.getId(), List.of(partner.getId()));
        ArgumentCaptor<WorkspaceGroupChangedEvent> eventCaptor = ArgumentCaptor.forClass(WorkspaceGroupChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getAction()).isEqualTo("UPDATED");
        assertThat(eventCaptor.getValue().getExplicitRecipientIds()).containsExactlyInAnyOrder(owner.getId(), partner.getId());
    }

    @Test
    void notifyGroupsOnWorkspaceDelete_notifiesOwnerAndEligibleSharedMembersOnly() {
        WorkspaceGroup group = createGroup(owner, true, Set.of(ws1, ws2));
        when(groupRepository.findAllByWorkspaceId(ws1.getId())).thenReturn(List.of(group));

        service.notifyGroupsOnWorkspaceDelete(ws1.getId());

        ArgumentCaptor<WorkspaceGroupChangedEvent> eventCaptor = ArgumentCaptor.forClass(WorkspaceGroupChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getAction()).isEqualTo("UPDATED");
        assertThat(eventCaptor.getValue().getExplicitRecipientIds()).containsExactlyInAnyOrder(owner.getId(), partner.getId());
    }

    @Test
    void notifySharedGroupsOnUserDelete_notifiesEligibleMembersExcludingDeletedOwner() {
        WorkspaceGroup sharedGroup = createGroup(owner, true, Set.of(ws1, ws2));
        when(groupRepository.findAllByOwner_IdAndSharedTrue(owner.getId())).thenReturn(List.of(sharedGroup));

        service.notifySharedGroupsOnUserDelete(owner.getId());

        ArgumentCaptor<WorkspaceGroupChangedEvent> eventCaptor = ArgumentCaptor.forClass(WorkspaceGroupChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        assertThat(eventCaptor.getValue().getAction()).isEqualTo("DELETED");
        assertThat(eventCaptor.getValue().getExplicitRecipientIds()).containsExactlyInAnyOrder(partner.getId());
    }

    private User createUser(String email, String name) {
        User u = new User(email, "hash", name);
        u.setId(UUID.randomUUID());
        return u;
    }

    private Workspace createWorkspace(String name, User wsOwner, Set<User> members, Instant createdAt) {
        Workspace ws = new Workspace(name, wsOwner);
        ws.setId(UUID.randomUUID());
        ws.setCreatedAt(createdAt);
        ws.setMembers(new java.util.HashSet<>(members));
        return ws;
    }

    private WorkspaceGroup createGroup(User groupOwner, boolean shared, Set<Workspace> workspaces) {
        WorkspaceGroup g = new WorkspaceGroup("Domacnosti", groupOwner);
        g.setId(UUID.randomUUID());
        g.setShared(shared);
        g.setCreatedAt(Instant.now());
        g.setWorkspaces(new java.util.HashSet<>(workspaces));
        return g;
    }
}
