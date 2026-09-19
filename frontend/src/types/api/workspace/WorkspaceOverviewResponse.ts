import type { TaskResponse, ShopItem, MealPlanResponse } from "@/types";

export interface WorkspaceOverviewResponse {
    tasks: TaskResponse[];
    shopItems: ShopItem[];
    todayMeals: MealPlanResponse[];
    tomorrowMeals: MealPlanResponse[];
}