import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { mealService } from '@/services/mealService';
import type { MealPlanFormValues } from "@/lib/validations/meal-plan-schema";
import {isValidUuid, withUndo} from "@/lib/utils.ts";
import type {MealPlanResponse} from "@/types";
import {toast} from "sonner";
import {WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";
import i18n from "@/i18n";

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
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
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
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useDeleteMealPlan(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: withUndo<string>((mealId) => mealService.deleteMealPlan(workspaceId, mealId), () => i18n.t("meals.removedToast")),
        onMutate: async (mealId: string) => {
            await queryClient.cancelQueries({queryKey: mealKeys.list(workspaceId)});

            const queries = queryClient.getQueriesData<MealPlanResponse[]>({queryKey: mealKeys.list(workspaceId)});
            const previousData = queries.map(([key, data]) => ({key, data}));

            queries.forEach(([queryKey, oldData]) => {
                if (oldData) {
                    queryClient.setQueryData(queryKey, oldData.filter(m => m.id !== mealId));
                }
            });

            return {previousData};
        },
        onError: (err, _mealId, context) => {
            if (context?.previousData) {
                context.previousData.forEach(({key, data}) => {
                    queryClient.setQueryData(key, data);
                });
            }
            if (err.message !== "UNDO_ACTION") {
                toast.error(i18n.t("meals.failedRemove"));
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview']});
        }
    });
}