package com.mir.homesync.domain.task;

import com.mir.homesync.domain.task.dto.TaskRequest;
import com.mir.homesync.domain.task.dto.TaskResponse;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.events.ActionType;
import com.mir.homesync.events.task.TaskBulkDeletedEvent;
import com.mir.homesync.events.task.TaskUpdatedEvent;
import com.mir.homesync.events.task.TasksBulkStatusUpdatedEvent;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class TaskService {
    private final TaskRepository taskRepository;
    private final WorkspaceRepository workspaceRepository;
    private final UserRepository userRepository;

    private final ApplicationEventPublisher eventPublisher;

    public TaskService(TaskRepository taskRepository, WorkspaceRepository workspaceRepository, UserRepository userRepository, ApplicationEventPublisher eventPublisher) {
        this.taskRepository = taskRepository;
        this.workspaceRepository = workspaceRepository;
        this.userRepository = userRepository;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public Task createTask(UUID workspaceId, TaskRequest request, UUID currentUserId) {
        Workspace workspace = workspaceRepository.findByIdAndMemberId(workspaceId, currentUserId)
                .orElseThrow(ForbiddenException::new);

        User assignee = null;
        if (request.getAssigneeId() != null) {
            if (!workspaceRepository.existsByIdAndMemberId(workspaceId, request.getAssigneeId())) {
                throw new BadRequestException();
            }

            assignee = userRepository.findById(request.getAssigneeId())
                    .orElseThrow(NotFoundException::new);
        }

        Task task = new Task(request.getTitle(), workspace, assignee);
        task.setDescription(request.getDescription());
        task.setDueDate(request.getDueDate());

        task = taskRepository.saveAndFlush(task);

        eventPublisher.publishEvent(new TaskUpdatedEvent(this, workspaceId, new TaskResponse(task), ActionType.CREATED));
        return task;
    }

    @Transactional(readOnly = true)
    public List<Task> getWorkspaceTasks(UUID workspaceId, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        return taskRepository.findAllByWorkspaceIdSorted(workspaceId);
    }

    @Transactional
    public Task toggleTaskCompletion(UUID workspaceId, UUID taskId, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        Task task = taskRepository.findById(taskId)
                .orElseThrow(NotFoundException::new);

        if (!task.getWorkspace().getId().equals(workspaceId)) {
            throw new NotFoundException();
        }

        task.setCompleted(!task.isCompleted());
        eventPublisher.publishEvent(new TaskUpdatedEvent(this, workspaceId, new TaskResponse(task), ActionType.UPDATED));

        // Hibernate will catch and save the changes via Dirty Checking
        return task;
    }

    @Transactional
    public void markAllAsCompleted(UUID workspaceId, boolean completed, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }
        int affectedRows = taskRepository.updateAllCompletionStatus(workspaceId, completed);
        if (affectedRows > 0) {
            eventPublisher.publishEvent(new TasksBulkStatusUpdatedEvent(this, workspaceId, completed));
        }
    }

    @Transactional
    public Task updateTask(UUID workspaceId, UUID taskId, TaskRequest request, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        Task task = taskRepository.findById(taskId)
                .orElseThrow(NotFoundException::new);

        if (!task.getWorkspace().getId().equals(workspaceId)) {
            throw new NotFoundException();
        }

        task.setTitle(request.getTitle());
        task.setDescription(request.getDescription());
        task.setDueDate(request.getDueDate());
        task.setCompleted(request.isCompleted());

        if (request.getAssigneeId() == null) {
            task.setAssignee(null);
        } else {
            UUID currentAssigneeId = task.getAssignee() != null ? task.getAssignee().getId() : null;
            if (!request.getAssigneeId().equals(currentAssigneeId)) {
                if (!workspaceRepository.existsByIdAndMemberId(workspaceId, request.getAssigneeId())) {
                    throw new BadRequestException();
                }

                User newAssignee = userRepository.findById(request.getAssigneeId())
                        .orElseThrow(NotFoundException::new);
                task.setAssignee(newAssignee);
            }
        }

        eventPublisher.publishEvent(new TaskUpdatedEvent(this, workspaceId, new TaskResponse(task), ActionType.UPDATED));

        return task;
    }

    @Transactional
    public void deleteTask(UUID workspaceId, UUID taskId, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        Task task = taskRepository.findById(taskId)
                .orElseThrow(NotFoundException::new);

        if (!task.getWorkspace().getId().equals(workspaceId)) {
            throw new NotFoundException();
        }

        TaskResponse deletedTaskResponse = new TaskResponse(task);
        eventPublisher.publishEvent(new TaskUpdatedEvent(this, workspaceId, deletedTaskResponse, ActionType.DELETED));

        taskRepository.delete(task);
    }

    @Transactional
    public void deleteTasksBulk(UUID workspaceId, List<UUID> taskIds, UUID currentUserId) {
        if (!workspaceRepository.existsByIdAndMemberId(workspaceId, currentUserId)) {
            throw new ForbiddenException();
        }

        if (taskIds == null || taskIds.isEmpty()) {
            return;
        }

        eventPublisher.publishEvent(new TaskBulkDeletedEvent(this, workspaceId, taskIds));

        taskRepository.deleteAllByWorkspaceIdAndIdIn(workspaceId, taskIds);
    }
}
