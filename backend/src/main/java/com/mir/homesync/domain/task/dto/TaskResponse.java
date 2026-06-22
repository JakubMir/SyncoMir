package com.mir.homesync.domain.task.dto;

import com.mir.homesync.domain.task.Task;
import com.mir.homesync.utils.response.ResponseDto;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaskResponse implements ResponseDto {
    @NotNull
    private UUID id;

    @NotBlank
    private String title;

    private String description;

    @NotNull
    private boolean completed;

    private LocalDate dueDate;

    private AssigneeDto assignee;

    private Instant createdAt;

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class AssigneeDto {
        private UUID id;
        private String name;
    }

    public TaskResponse(Task task){
        this.id = task.getId();
        this.title = task.getTitle();
        this.description = task.getDescription();
        this.completed = task.isCompleted();
        this.dueDate = task.getDueDate();
        this.createdAt = task.getCreatedAt();

        if (task.getAssignee() != null) {
            this.assignee = new AssigneeDto(task.getAssignee().getId(), task.getAssignee().getName());
        }
    }
}