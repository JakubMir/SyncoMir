package com.mir.homesync.domain.task;

import com.mir.homesync.domain.task.dto.TaskBulkDeleteRequest;
import com.mir.homesync.domain.task.dto.TaskRequest;
import com.mir.homesync.domain.task.dto.TaskResponse;
import com.mir.homesync.domain.user.User;
import com.mir.homesync.utils.response.ArrayResponse;
import com.mir.homesync.utils.response.ObjectResponse;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("tasks")
@Validated
public class TaskController {
    private final TaskService taskService;

    @Autowired
    public TaskController(TaskService taskService){
        this.taskService = taskService;
    }

    @PostMapping(value = "/{workspaceId}/create", produces = "application/json")
    @ResponseStatus(HttpStatus.CREATED)
    @Valid
    public ObjectResponse<TaskResponse> createTask(
            @PathVariable UUID workspaceId,
            @RequestBody @Valid TaskRequest taskRequest,
            @AuthenticationPrincipal User currentUser){
        Task task = taskService.createTask(workspaceId, taskRequest, currentUser.getId());

        return ObjectResponse.of(task, TaskResponse::new);
    }

    @GetMapping(value = "/{workspaceId}", produces = "application/json")
    public ArrayResponse<TaskResponse> getWorkspaceTasks(
            @PathVariable UUID workspaceId,
            @AuthenticationPrincipal User currentUser) {
        List<Task> tasks = taskService.getWorkspaceTasks(workspaceId, currentUser.getId());

        return ArrayResponse.of(tasks, TaskResponse::new);
    }

    @PatchMapping(value = "/{workspaceId}/{taskId}", consumes = "application/json", produces = "application/json")
    @Valid
    public ObjectResponse<TaskResponse> updateTask(
            @PathVariable UUID workspaceId,
            @PathVariable UUID taskId,
            @RequestBody @Valid TaskRequest taskRequest,
            @AuthenticationPrincipal User currentUser) {
        Task task = taskService.updateTask(workspaceId, taskId, taskRequest, currentUser.getId());
        return ObjectResponse.of(task, TaskResponse::new);
    }

    @PatchMapping(value = "/{workspaceId}/{taskId}/toggle", produces = "application/json")
    public ObjectResponse<TaskResponse> toggleTaskCompletion(
            @PathVariable UUID workspaceId,
            @PathVariable UUID taskId,
            @AuthenticationPrincipal User currentUser) {
        Task task = taskService.toggleTaskCompletion(workspaceId, taskId, currentUser.getId());
        return ObjectResponse.of(task, TaskResponse::new);
    }

    @PatchMapping(value = "/{workspaceId}/complete-all")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void completeAllTasks(
            @PathVariable UUID workspaceId,
            @RequestParam(defaultValue = "true") boolean completed,
            @AuthenticationPrincipal User currentUser) {
        taskService.markAllAsCompleted(workspaceId, completed, currentUser.getId());
    }

    @DeleteMapping(value = "/{workspaceId}/{taskId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTask(
            @PathVariable UUID workspaceId,
            @PathVariable UUID taskId,
            @AuthenticationPrincipal User currentUser) {
        taskService.deleteTask(workspaceId, taskId, currentUser.getId());
    }

    @DeleteMapping(value = "/{workspaceId}/bulk", consumes = "application/json")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteTasksBulk(
            @PathVariable UUID workspaceId,
            @RequestBody @Valid TaskBulkDeleteRequest request,
            @AuthenticationPrincipal User currentUser) {
        taskService.deleteTasksBulk(workspaceId, request.getTaskIds(), currentUser.getId());
    }
}
