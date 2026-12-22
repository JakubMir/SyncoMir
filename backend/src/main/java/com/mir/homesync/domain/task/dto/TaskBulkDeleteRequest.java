package com.mir.homesync.domain.task.dto;

import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;
import java.util.UUID;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class TaskBulkDeleteRequest {
    @NotEmpty
    @Size(max = 100)
    private List<@NotNull UUID> taskIds;
}
