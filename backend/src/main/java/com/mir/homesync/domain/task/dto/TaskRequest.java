package com.mir.homesync.domain.task.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaskRequest {

    @NotBlank
    @Size(min = 1, max = 50)
    private String title;

    @Size(max = 100)
    private String description;

    private LocalDate dueDate;

    private UUID assigneeId;

    private boolean completed;
}
