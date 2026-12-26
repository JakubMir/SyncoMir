import { useMutation, useQueries, useQuery, useQueryClient } from "@tanstack/react-query";
import { format, parseISO } from "date-fns";
import { groupService } from "@/services/groupService.ts";
import { workspaceService } from "@/services/workspaceService.ts";
import { shopItemService } from "@/services/shopItemService.ts";
import { taskService } from "@/services/taskService.ts";
import { mealService } from "@/services/mealService.ts";
import { useAuthStore } from "@/store/authStore.ts";
import { workspaceKeys } from "@/hooks/use-workspaces.ts";
import { shopItemKeys } from "@/hooks/use-shop-items.ts";
import { taskKeys } from "@/hooks/use-tasks.ts";
import { mealKeys } from "@/hooks/use-meals.ts";
import { isValidUuid } from "@/lib/utils.ts";
import type {
    AggregatedItem,
    MealPlan,
    MealPlanResponse,
    ShopItem,
    TaskResponse,
    Workspace,
    WorkspaceGroupRequest,
} from "@/types";

export const GROUPS_QUERY_KEY = ["groups"] as const;

export const groupKeys = {
    all: GROUPS_QUERY_KEY,
    list: (userId: string | undefined) => [...GROUPS_QUERY_KEY, userId] as const,
    detail: (groupId: string) => [...GROUPS_QUERY_KEY, "detail", groupId] as const,
};

export function useWorkspaceGroups() {
    const userId = useAuthStore((state) => state.user?.id);
    return useQuery({
        queryKey: groupKeys.list(userId),
        queryFn: () => groupService.getGroups(),
        enabled: !!userId,
    });
}

export function useWorkspaceGroup(groupId: string | undefined) {
    return useQuery({
        queryKey: groupKeys.detail(groupId ?? ""),
        queryFn: () => groupService.getGroup(groupId!),
        enabled: isValidUuid(groupId),
    });
}

export function useCreateWorkspaceGroup() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: WorkspaceGroupRequest) => groupService.createGroup(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
        },
    });
}

export function useUpdateWorkspaceGroup(groupId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: WorkspaceGroupRequest) => groupService.updateGroup(groupId, data),
        onSuccess: (updated) => {
            queryClient.setQueryData(groupKeys.detail(groupId), updated);
            queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
        },
    });
}

export function useDeleteWorkspaceGroup() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (groupId: string) => groupService.deleteGroup(groupId),
        onSuccess: (_data, groupId) => {
            queryClient.removeQueries({ queryKey: groupKeys.detail(groupId) });
            queryClient.invalidateQueries({ queryKey: GROUPS_QUERY_KEY });
        },
    });
}

const sortAggregatedTasks = (a: AggregatedItem<TaskResponse>, b: AggregatedItem<TaskResponse>) => {
    if (a.item.completed !== b.item.completed) return a.item.completed ? 1 : -1;

    if (a.item.dueDate || b.item.dueDate) {
        if (!a.item.dueDate) return 1;
        if (!b.item.dueDate) return -1;
        const dateA = parseISO(a.item.dueDate).getTime();
        const dateB = parseISO(b.item.dueDate).getTime();
        if (dateA !== dateB) return dateA - dateB;
    }

    return new Date(b.item.createdAt).getTime() - new Date(a.item.createdAt).getTime();
};

export function useGroupOverview(workspaces: Workspace[]) {
    const clientDate = format(new Date(), "yyyy-MM-dd");

    return useQueries({
        queries: workspaces.map((ws) => ({
            queryKey: workspaceKeys.overview(ws.id),
            queryFn: () => workspaceService.getOverview(ws.id, clientDate),
            enabled: isValidUuid(ws.id),
        })),
        combine: (results) => {
            const shopItems: AggregatedItem<ShopItem>[] = [];
            const todayMeals: AggregatedItem<MealPlan>[] = [];
            const tomorrowMeals: AggregatedItem<MealPlan>[] = [];
            const tasks: AggregatedItem<TaskResponse>[] = [];

            results.forEach((res, idx) => {
                const ws = workspaces[idx];
                if (!ws || !res.data) return;

                for (const item of res.data.shopItems) {
                    shopItems.push({ item, workspace: ws });
                }
                for (const meal of res.data.todayMeals) {
                    todayMeals.push({ item: meal, workspace: ws });
                }
                for (const meal of res.data.tomorrowMeals) {
                    tomorrowMeals.push({ item: meal, workspace: ws });
                }
                for (const task of res.data.tasks) {
                    tasks.push({ item: task, workspace: ws });
                }
            });

            tasks.sort(sortAggregatedTasks);

            const failedResults = results.filter((r) => r.isError);
            const isError = results.length > 0 && failedResults.length === results.length;

            return {
                shopItems,
                todayMeals,
                tomorrowMeals,
                tasks,
                isLoading: results.some((r) => r.isLoading),
                isError,
                hasPartialError: failedResults.length > 0 && !isError,
                refetchFailed: () => {
                    failedResults.forEach((r) => {
                        void r.refetch();
                    });
                },
            };
        },
    });
}

export function useGroupShopItems(workspaces: Workspace[]) {
    return useQueries({
        queries: workspaces.map((ws) => ({
            queryKey: shopItemKeys.list(ws.id),
            queryFn: () => shopItemService.getItems(ws.id),
            enabled: isValidUuid(ws.id),
        })),
        combine: (results) => {
            const items: AggregatedItem<ShopItem>[] = [];
            results.forEach((res, idx) => {
                const ws = workspaces[idx];
                if (!ws || !res.data) return;
                const sortedWsItems = [...res.data].sort((a, b) => a.position - b.position);
                for (const item of sortedWsItems) {
                    items.push({ item, workspace: ws });
                }
            });

            const failedResults = results.filter((r) => r.isError);
            const isError = results.length > 0 && failedResults.length === results.length;

            return {
                items,
                isLoading: results.some((r) => r.isLoading),
                isError,
                hasPartialError: failedResults.length > 0 && !isError,
                refetchFailed: () => {
                    failedResults.forEach((r) => {
                        void r.refetch();
                    });
                },
            };
        },
    });
}

export function useGroupTasks(workspaces: Workspace[]) {
    return useQueries({
        queries: workspaces.map((ws) => ({
            queryKey: taskKeys.list(ws.id),
            queryFn: () => taskService.getWorkspaceTasks(ws.id),
            enabled: isValidUuid(ws.id),
            staleTime: Infinity,
        })),
        combine: (results) => {
            const tasks: AggregatedItem<TaskResponse>[] = [];
            results.forEach((res, idx) => {
                const ws = workspaces[idx];
                if (!ws || !res.data) return;
                for (const task of res.data) {
                    tasks.push({ item: task, workspace: ws });
                }
            });

            tasks.sort(sortAggregatedTasks);

            const failedResults = results.filter((r) => r.isError);
            const isError = results.length > 0 && failedResults.length === results.length;

            return {
                tasks,
                isLoading: results.some((r) => r.isLoading),
                isError,
                hasPartialError: failedResults.length > 0 && !isError,
                refetchFailed: () => {
                    failedResults.forEach((r) => {
                        void r.refetch();
                    });
                },
            };
        },
    });
}

export function useGroupMeals(workspaces: Workspace[], fromDate: string, toDate: string) {
    return useQueries({
        queries: workspaces.map((ws) => ({
            queryKey: mealKeys.listRange(ws.id, fromDate, toDate),
            queryFn: () => mealService.getMealPlans(ws.id, fromDate, toDate),
            enabled: isValidUuid(ws.id) && !!fromDate && !!toDate,
        })),
        combine: (results) => {
            const meals: AggregatedItem<MealPlanResponse>[] = [];
            results.forEach((res, idx) => {
                const ws = workspaces[idx];
                if (!ws || !res.data) return;
                for (const meal of res.data) {
                    meals.push({ item: meal, workspace: ws });
                }
            });

            meals.sort(
                (a, b) => new Date(a.item.createdAt).getTime() - new Date(b.item.createdAt).getTime()
            );

            const failedResults = results.filter((r) => r.isError);
            const isError = results.length > 0 && failedResults.length === results.length;

            return {
                meals,
                isLoading: results.some((r) => r.isLoading),
                isError,
                hasPartialError: failedResults.length > 0 && !isError,
                refetchFailed: () => {
                    failedResults.forEach((r) => {
                        void r.refetch();
                    });
                },
            };
        },
    });
}
