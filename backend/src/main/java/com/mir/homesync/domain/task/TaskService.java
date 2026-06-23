package com.mir.homesync.domain.task;

import com.mir.homesync.domain.task.dto.TaskRequest;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.domain.user.UserRepository;
import com.mir.homesync.domain.workspace.Workspace;
import com.mir.homesync.domain.workspace.WorkspaceRepository;
import com.mir.homesync.utils.exceptions.BadRequestException;
import com.mir.homesync.utils.exceptions.ForbiddenException;
import com.mir.homesync.utils.exceptions.NotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
public class TaskService {
    private final TaskRepository taskRepository;
    private final WorkspaceRepository workspaceRepository;
    private final UserRepository userRepository;

    public TaskService(TaskRepository taskRepository, WorkspaceRepository workspaceRepository, UserRepository userRepository) {
        this.taskRepository = taskRepository;
        this.workspaceRepository = workspaceRepository;
        this.userRepository = userRepository;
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

        return taskRepository.save(task);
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

        // Hibernate will catch and save the changes via Dirty Checking
        return task;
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

        taskRepository.delete(task);
    }
}
