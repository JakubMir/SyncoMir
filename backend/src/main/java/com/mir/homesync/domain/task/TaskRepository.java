package com.mir.homesync.domain.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<Task, UUID> {
    Optional<Task> findByIdAndWorkspaceId(UUID id, UUID workspaceId);
    // Unfinished and new tasks on top, sort by due date
    // Prevent N+1 problem by getting assigned User in one query
    @Query("SELECT t FROM Task t LEFT JOIN FETCH t.assignee WHERE t.workspace.id = :workspaceId ORDER BY t.completed ASC, t.dueDate ASC NULLS LAST, t.createdAt DESC")
    List<Task> findAllByWorkspaceIdSorted(UUID workspaceId);

    // Bulk delete - avoid N+1 problem
    @Modifying
    @Query("DELETE FROM Task t WHERE t.workspace.id = :workspaceId AND t.id IN :taskIds")
    void deleteAllByWorkspaceIdAndIdIn(UUID workspaceId, List<UUID> taskIds);

    @Modifying
    @Query("UPDATE Task t SET t.assignee = null WHERE t.assignee.id = :userId")
    void clearAssigneeFromAllTasks(UUID userId);

    @Modifying
    @Query("UPDATE Task t SET t.assignee = null WHERE t.assignee.id = :userId AND t.workspace.id = :workspaceId")
    void clearAssigneeInWorkspace(UUID userId, UUID workspaceId);

    @Modifying
    @Query("UPDATE Task t SET t.assignee = null WHERE t.assignee.id IN :userIds AND t.workspace.id = :workspaceId")
    void clearAssigneesInWorkspace(List<UUID> userIds, UUID workspaceId);

    @Modifying
    @Query("DELETE FROM Task t WHERE t.workspace.id = :workspaceId")
    void deleteAllByWorkspaceId(UUID workspaceId);

    @Modifying
    @Query("UPDATE Task t SET t.completed = :completed WHERE t.workspace.id = :workspaceId AND t.completed != :completed")
    int updateAllCompletionStatus(UUID workspaceId, boolean completed);
}
