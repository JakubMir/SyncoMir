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
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
public class WorkspaceGroupService {

    static final int MIN_WORKSPACES = 2;
    static final int MAX_WORKSPACES = 10;
    static final int MAX_OWNED_GROUPS = 20;

    private final WorkspaceGroupRepository groupRepository;
    private final WorkspaceRepository workspaceRepository;
    private final UserRepository userRepository;
    private final ApplicationEventPublisher eventPublisher;

    public WorkspaceGroupService(
            WorkspaceGroupRepository groupRepository,
            WorkspaceRepository workspaceRepository,
            UserRepository userRepository,
            ApplicationEventPublisher eventPublisher
    ) {
        this.groupRepository = groupRepository;
        this.workspaceRepository = workspaceRepository;
        this.userRepository = userRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional(readOnly = true)
    public List<WorkspaceGroupResponse> getVisibleGroups(UUID currentUserId) {
        return groupRepository.findVisibleForUser(currentUserId).stream()
                .map(group -> toVisibleResponse(group, currentUserId))
                .toList();
    }

    @Transactional(readOnly = true)
    public WorkspaceGroupResponse getVisibleGroup(UUID groupId, UUID currentUserId) {
        WorkspaceGroup group = groupRepository.findByIdWithWorkspaces(groupId)
                .orElseThrow(ForbiddenException::new);

        List<Workspace> accessibleWorkspaces = filterAccessibleWorkspaces(group, currentUserId);
        if (!canViewGroup(group, currentUserId, accessibleWorkspaces.size())) {
            throw new ForbiddenException();
        }

        return new WorkspaceGroupResponse(group, accessibleWorkspaces);
    }

    @Transactional
    public WorkspaceGroupResponse createGroup(WorkspaceGroupRequest request, UUID currentUserId) {
        Set<UUID> uniqueWorkspaceIds = normalizeAndValidateWorkspaceIds(request.getWorkspaceIds());

        if (groupRepository.countByOwner_Id(currentUserId) >= MAX_OWNED_GROUPS) {
            throw new BadRequestException();
        }

        User owner = userRepository.findById(currentUserId).orElseThrow(NotFoundException::new);
        List<Workspace> workspaces = resolveAccessibleWorkspaces(uniqueWorkspaceIds, currentUserId);

        WorkspaceGroup group = new WorkspaceGroup(request.getName().trim(), owner);
        group.setIcon(request.getIcon());
        group.setColor(request.getColor());
        group.setShared(request.isShared());
        group.setWorkspaces(new HashSet<>(workspaces));

        WorkspaceGroup saved = groupRepository.save(group);

        Set<UUID> recipients = collectRecipients(saved, saved.isShared(), Set.of());
        eventPublisher.publishEvent(new WorkspaceGroupChangedEvent(this, saved.getId(), "CREATED", recipients));

        return new WorkspaceGroupResponse(saved, workspaces);
    }

    @Transactional
    public WorkspaceGroupResponse updateGroup(UUID groupId, WorkspaceGroupRequest request, UUID currentUserId) {
        WorkspaceGroup group = groupRepository.findByIdWithWorkspaces(groupId)
                .orElseThrow(NotFoundException::new);

        if (!group.isOwnedBy(currentUserId)) {
            throw new ForbiddenException();
        }

        Set<UUID> uniqueWorkspaceIds = normalizeAndValidateWorkspaceIds(request.getWorkspaceIds());
        List<Workspace> nextWorkspaces = resolveAccessibleWorkspaces(uniqueWorkspaceIds, currentUserId);

        boolean wasShared = group.isShared();
        Set<UUID> previousRecipients = collectRecipients(group, wasShared, Set.of());

        group.setName(request.getName().trim());
        group.setIcon(request.getIcon());
        group.setColor(request.getColor());
        group.setShared(request.isShared());
        group.setWorkspaces(new HashSet<>(nextWorkspaces));

        WorkspaceGroup saved = groupRepository.save(group);

        Set<UUID> recipients = collectRecipients(saved, saved.isShared(), previousRecipients);
        eventPublisher.publishEvent(new WorkspaceGroupChangedEvent(this, saved.getId(), "UPDATED", recipients));

        return new WorkspaceGroupResponse(saved, nextWorkspaces);
    }

    @Transactional
    public void deleteGroup(UUID groupId, UUID currentUserId) {
        WorkspaceGroup group = groupRepository.findByIdWithWorkspaces(groupId)
                .orElseThrow(NotFoundException::new);

        if (!group.isOwnedBy(currentUserId)) {
            throw new ForbiddenException();
        }

        Set<UUID> recipients = collectRecipients(group, group.isShared(), Set.of());
        UUID deletedId = group.getId();

        groupRepository.delete(group);
        eventPublisher.publishEvent(new WorkspaceGroupChangedEvent(this, deletedId, "DELETED", recipients));
    }

    @Transactional
    public void pruneWorkspaceForRemovedUsers(UUID workspaceId, Collection<UUID> removedUserIds) {
        if (removedUserIds == null || removedUserIds.isEmpty()) {
            return;
        }

        List<WorkspaceGroup> affectedGroups = groupRepository.findAllByOwnerIdsAndWorkspaceId(removedUserIds, workspaceId);
        if (affectedGroups.isEmpty()) {
            return;
        }

        // Capture recipients before native SQL clears the persistence context
        Map<UUID, Set<UUID>> notifications = new LinkedHashMap<>();
        for (WorkspaceGroup group : affectedGroups) {
            notifications.put(group.getId(), collectRecipients(group, group.isShared(), Set.of()));
        }

        groupRepository.removeWorkspaceFromGroupsOwnedByUsers(workspaceId, removedUserIds);

        notifications.forEach((groupId, recipients) ->
                eventPublisher.publishEvent(new WorkspaceGroupChangedEvent(this, groupId, "UPDATED", recipients))
        );
    }

    @Transactional
    public void notifySharedGroupsOnUserDelete(UUID deletingUserId) {
        List<WorkspaceGroup> sharedGroups = groupRepository.findAllByOwner_IdAndSharedTrue(deletingUserId);
        for (WorkspaceGroup group : sharedGroups) {
            Set<UUID> recipients = collectRecipients(group, true, Set.of());
            recipients.remove(deletingUserId);
            if (!recipients.isEmpty()) {
                eventPublisher.publishEvent(new WorkspaceGroupChangedEvent(this, group.getId(), "DELETED", recipients));
            }
        }
    }

    private Set<UUID> normalizeAndValidateWorkspaceIds(List<UUID> workspaceIds) {
        if (workspaceIds == null) {
            throw new BadRequestException();
        }
        Set<UUID> uniqueIds = workspaceIds.stream()
                .filter(Objects::nonNull)
                .collect(Collectors.toCollection(LinkedHashSet::new));

        if (uniqueIds.size() < MIN_WORKSPACES || uniqueIds.size() > MAX_WORKSPACES) {
            throw new BadRequestException();
        }
        return uniqueIds;
    }

    private List<Workspace> resolveAccessibleWorkspaces(Set<UUID> requestedIds, UUID callerId) {
        Map<UUID, Workspace> accessibleById = workspaceRepository.findAllByMembers_IdOrderByCreatedAtDesc(callerId)
                .stream()
                .collect(Collectors.toMap(Workspace::getId, Function.identity()));

        List<Workspace> resolved = new ArrayList<>(requestedIds.size());
        for (UUID workspaceId : requestedIds) {
            Workspace workspace = accessibleById.get(workspaceId);
            if (workspace == null) {
                throw new ForbiddenException();
            }
            resolved.add(workspace);
        }
        return resolved;
    }

    private WorkspaceGroupResponse toVisibleResponse(WorkspaceGroup group, UUID callerId) {
        return new WorkspaceGroupResponse(group, filterAccessibleWorkspaces(group, callerId));
    }

    private List<Workspace> filterAccessibleWorkspaces(WorkspaceGroup group, UUID callerId) {
        return group.getWorkspaces().stream()
                .filter(ws -> ws.hasMember(callerId))
                .toList();
    }

    private boolean canViewGroup(WorkspaceGroup group, UUID callerId, int accessibleCount) {
        return group.isOwnedBy(callerId) || (group.isShared() && accessibleCount >= MIN_WORKSPACES);
    }

    private Set<UUID> collectRecipients(WorkspaceGroup group, boolean includeWorkspaceMembers, Set<UUID> seed) {
        Set<UUID> recipients = new LinkedHashSet<>(seed);
        if (group.getOwner() != null && group.getOwner().getId() != null) {
            recipients.add(group.getOwner().getId());
        }
        if (includeWorkspaceMembers) {
            for (Workspace ws : group.getWorkspaces()) {
                for (User member : ws.getMembers()) {
                    if (member.getId() != null) {
                        recipients.add(member.getId());
                    }
                }
            }
        }
        return recipients;
    }
}
