import { useMutation, useQueryClient } from "@tanstack/react-query";
import { parseISO } from "date-fns";
import { isAxiosError } from "axios";
import { toast } from "sonner";
import i18n from "@/i18n";
import { taskService } from "@/services/taskService";
import { shopItemService } from "@/services/shopItemService";
import { mealService } from "@/services/mealService";
import { taskKeys } from "@/hooks/use-tasks";
import { shopItemKeys } from "@/hooks/use-shop-items";
import { mealKeys } from "@/hooks/use-meals";
import { WORKSPACES_QUERY_KEY } from "@/hooks/use-workspaces";
import type { MealPlan, ShopItem, TaskResponse, Workspace } from "@/types";

interface CopyTaskVariables {
    targetWorkspace: Workspace;
    task: {
        title: string;
        description?: string | null;
        dueDate?: string | null;
    };
}

export function useCopyTaskToWorkspace() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ targetWorkspace, task }: CopyTaskVariables) =>
            taskService.createTask(targetWorkspace.id, {
                title: task.title,
                description: task.description ?? null,
                dueDate: task.dueDate ?? null,
                completed: false,
                assigneeId: null,
            }),
        onSuccess: (newTask, { targetWorkspace }) => {
            queryClient.setQueryData<TaskResponse[]>(
                taskKeys.list(targetWorkspace.id),
                (oldTasks) => {
                    if (!oldTasks) return undefined;
                    if (oldTasks.some((t) => t.id === newTask.id)) return oldTasks;
                    return [...oldTasks, newTask];
                }
            );
            queryClient.invalidateQueries({ queryKey: taskKeys.list(targetWorkspace.id) });
            queryClient.invalidateQueries({
                queryKey: [...WORKSPACES_QUERY_KEY, targetWorkspace.id, "overview"],
            });
            toast.success(i18n.t("copy.copiedTo", { workspace: targetWorkspace.name }));
        },
        onError: () => {
            toast.error(i18n.t("copy.failed"));
        },
    });
}

interface CopyShopItemVariables {
    targetWorkspace: Workspace;
    item: Pick<ShopItem, "title" | "description">;
}

export function useCopyShopItemToWorkspace() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: ({ targetWorkspace, item }: CopyShopItemVariables) =>
            shopItemService.createItem(targetWorkspace.id, {
                title: item.title,
                description: item.description ?? null,
                isBought: false,
            }),
        onSuccess: (newItem, { targetWorkspace }) => {
            queryClient.setQueryData<ShopItem[]>(
                shopItemKeys.list(targetWorkspace.id),
                (oldItems) => {
                    if (!oldItems) return undefined;
                    if (oldItems.some((i) => i.id === newItem.id)) return oldItems;
                    return [...oldItems, newItem].sort((a, b) => a.position - b.position);
                }
            );
            queryClient.invalidateQueries({ queryKey: shopItemKeys.list(targetWorkspace.id) });
            queryClient.invalidateQueries({
                queryKey: [...WORKSPACES_QUERY_KEY, targetWorkspace.id, "overview"],
            });
            toast.success(i18n.t("copy.copiedTo", { workspace: targetWorkspace.name }));
        },
        onError: () => {
            toast.error(i18n.t("copy.failed"));
        },
    });
}

interface CopyMealVariables {
    targetWorkspace: Workspace;
    meal: MealPlan;
}

export function useCopyMealToWorkspace() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: async ({ targetWorkspace, meal }: CopyMealVariables) => {
            const dates = [parseISO(meal.date)];
            if (meal.recipe?.id) {
                try {
                    return await mealService.createMealPlans(targetWorkspace.id, {
                        dates,
                        recipeId: meal.recipe.id,
                        customName: null,
                    });
                } catch (err) {
                    // Another user's private recipe may not be accessible in the target workspace;
                    // fall back cleanly to copying its name as a custom meal entry.
                    const status = isAxiosError(err) ? err.response?.status : undefined;
                    if (status === 403 || status === 404) {
                        return mealService.createMealPlans(targetWorkspace.id, {
                            dates,
                            recipeId: null,
                            customName: meal.recipe.name,
                        });
                    }
                    throw err;
                }
            }

            return mealService.createMealPlans(targetWorkspace.id, {
                dates,
                recipeId: null,
                customName: meal.customName ?? i18n.t("meals.deletedRecipe"),
            });
        },
        onSuccess: (_created, { targetWorkspace }) => {
            queryClient.invalidateQueries({ queryKey: mealKeys.list(targetWorkspace.id) });
            queryClient.invalidateQueries({
                queryKey: [...WORKSPACES_QUERY_KEY, targetWorkspace.id, "overview"],
            });
            toast.success(i18n.t("copy.copiedTo", { workspace: targetWorkspace.name }));
        },
        onError: (err) => {
            const status = isAxiosError(err) ? err.response?.status : undefined;
            if (status === 400) {
                toast.error(i18n.t("copy.failedMealLimit"));
                return;
            }
            toast.error(i18n.t("copy.failed"));
        },
    });
}
