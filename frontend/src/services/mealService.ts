import api from "@/api/api";
import type { ArrayResponse } from "@/types/api/ArrayResponse";
import type { ObjectResponse } from "@/types/api/ObjectResponse";
import { format } from "date-fns";
import type { MealPlanFormValues } from "@/lib/validations/meal-plan-schema";
import type { MealPlanRequest, MealPlanResponse } from "@/types";

export const mealService = {
    getMealPlans: async (workspaceId: string, from: string, to: string): Promise<MealPlanResponse[]> => {
        const response = await api.get<ArrayResponse<MealPlanResponse>>(
            `/meals/workspaces/${workspaceId}`,
            { params: { from, to } }
        );
        return response.data.data;
    },

    createMealPlans: async (workspaceId: string, data: MealPlanFormValues): Promise<MealPlanResponse[]> => {
        const payload: MealPlanRequest = {
            dates: data.dates.map(date => format(date, "yyyy-MM-dd")),
            recipeId: data.recipeId ?? null,
            customName: data.customName ?? null,
        };
        const response = await api.post<ArrayResponse<MealPlanResponse>>(`/meals/workspaces/${workspaceId}`, payload);
        return response.data.data;
    },

    updateMealPlan: async (workspaceId: string, mealPlanId: string, data: MealPlanFormValues): Promise<MealPlanResponse> => {
        const payload: MealPlanRequest = {
            dates: data.dates.map(date => format(date, "yyyy-MM-dd")),
            recipeId: data.recipeId ?? null,
            customName: data.customName ?? null,
        };
        const response = await api.put<ObjectResponse<MealPlanResponse>>(
            `/meals/workspaces/${workspaceId}/plans/${mealPlanId}`,
            payload
        );
        return response.data.data;
    },

    deleteMealPlan: async (workspaceId: string, mealPlanId: string): Promise<void> => {
        await api.delete(`/meals/workspaces/${workspaceId}/plans/${mealPlanId}`);
    }
};