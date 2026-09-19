import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mealService } from '@/services/mealService';
import type { MealPlanFormValues } from "@/lib/validations/meal-plan-schema";
import {isValidUuid} from "@/lib/utils.ts";

export const mealKeys = {
    all: ['meals'] as const,
    lists: () => [...mealKeys.all, 'list'] as const,
    list: (workspaceId: string) => [...mealKeys.lists(), workspaceId] as const,
    listRange: (workspaceId: string, from: string, to: string) =>
        [...mealKeys.list(workspaceId), { from, to }] as const,
};

export function useMealPlans(workspaceId: string, fromDate: string, toDate: string) {
    return useQuery({
        queryKey: mealKeys.listRange(workspaceId, fromDate, toDate),
        queryFn: () => mealService.getMealPlans(workspaceId, fromDate, toDate),
        enabled: isValidUuid(workspaceId) && !!fromDate && !!toDate,
    });
}

export function useCreateMealPlans(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: MealPlanFormValues) => mealService.createMealPlans(workspaceId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: mealKeys.list(workspaceId) });
        },
    });
}

export function useUpdateMealPlan(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ mealPlanId, data }: { mealPlanId: string; data: MealPlanFormValues }) =>
            mealService.updateMealPlan(workspaceId, mealPlanId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: mealKeys.list(workspaceId) });
        },
    });
}

export function useDeleteMealPlan(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (mealId: string) => mealService.deleteMealPlan(workspaceId, mealId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: mealKeys.list(workspaceId) });
        },
    });
}