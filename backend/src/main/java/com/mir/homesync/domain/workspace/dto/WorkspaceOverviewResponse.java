package com.mir.homesync.domain.workspace.dto;

import com.mir.homesync.domain.meal.dto.MealPlanResponse;
import com.mir.homesync.domain.shopitem.dto.ShopItemResponse;
import com.mir.homesync.domain.task.dto.TaskResponse;
import com.mir.homesync.utils.response.ResponseDto;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class WorkspaceOverviewResponse implements ResponseDto {
    private List<TaskResponse> tasks;
    private List<ShopItemResponse> shopItems;
    private List<MealPlanResponse> todayMeals;
    private List<MealPlanResponse> tomorrowMeals;
}