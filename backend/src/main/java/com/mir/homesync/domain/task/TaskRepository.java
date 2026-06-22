package com.mir.homesync.domain.task;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.UUID;

public interface TaskRepository extends JpaRepository<Task, UUID> {
    // Unfinished and new tasks on top, sort by due date
    // Prevent N+1 problem by getting assigned User in one query
    @Query("SELECT t FROM Task t LEFT JOIN FETCH t.assignee WHERE t.workspace.id = :workspaceId ORDER BY t.completed ASC, t.dueDate ASC NULLS LAST, t.createdAt DESC")
    List<Task> findAllByWorkspaceIdSorted(UUID workspaceId);
}
