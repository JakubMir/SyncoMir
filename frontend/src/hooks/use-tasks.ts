import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { parseISO } from 'date-fns';
import { taskService } from '@/services/taskService';
import type {TaskRequest, TaskResponse} from "@/types";
import {isValidUuid, withUndo} from "@/lib/utils.ts";
import {WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";
import {toast} from "sonner";
import i18n from "@/i18n";

export const taskKeys = {
    all: ['tasks'] as const,
    lists: () => [...taskKeys.all, 'list'] as const,
    list: (workspaceId: string) => [...taskKeys.lists(), { workspaceId }] as const,
};

const sortTasks = (a: TaskResponse, b: TaskResponse) => {
    if (a.completed !== b.completed) return a.completed ? 1 : -1;

    if (a.dueDate || b.dueDate) {
        if (!a.dueDate) return 1;
        if (!b.dueDate) return -1;
        const dateA = parseISO(a.dueDate).getTime();
        const dateB = parseISO(b.dueDate).getTime();
        if (dateA !== dateB) return dateA - dateB;
    }

    // Fallback
    const createdA = new Date(a.createdAt).getTime();
    const createdB = new Date(b.createdAt).getTime();
    return createdB - createdA;
};

export function useTasks(workspaceId: string | undefined) {
    return useQuery({
        queryKey: taskKeys.list(workspaceId!),
        queryFn: () => taskService.getWorkspaceTasks(workspaceId!),
        enabled: isValidUuid(workspaceId),
        staleTime: Infinity,
        select: (data) => [...data].sort(sortTasks)
    });
}

export function useToggleTask(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (taskId: string) => taskService.toggleTaskCompletion(workspaceId, taskId),

        // Optimistic update - instant checkbox change on author side
        onMutate: async (taskId: string) => {
            await queryClient.cancelQueries({ queryKey: taskKeys.list(workspaceId) });
            const previousTasks = queryClient.getQueryData<TaskResponse[]>(taskKeys.list(workspaceId));

            if (previousTasks) {
                queryClient.setQueryData<TaskResponse[]>(
                    taskKeys.list(workspaceId),
                    previousTasks.map((task) =>
                        task.id === taskId ? { ...task, completed: !task.completed } : task
                    )
                );
            }
            return { previousTasks };
        },
        onError: (_err, _taskId, context) => {
            if (context?.previousTasks) {
                queryClient.setQueryData(taskKeys.list(workspaceId), context.previousTasks);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useCompleteAllTasks(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (completed: boolean = true) => taskService.completeAll(workspaceId, completed),
        onMutate: async (completed) => {
            await queryClient.cancelQueries({ queryKey: taskKeys.list(workspaceId) });
            const previousTasks = queryClient.getQueryData<TaskResponse[]>(taskKeys.list(workspaceId));
            if (previousTasks) {
                queryClient.setQueryData<TaskResponse[]>(taskKeys.list(workspaceId), (old) =>
                    old ? old.map((t) => ({ ...t, completed })) : []
                );
            }
            return { previousTasks };
        },
        onError: (_err, _vars, context) => {
            if (context?.previousTasks) {
                queryClient.setQueryData(taskKeys.list(workspaceId), context.previousTasks);
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useCreateTask(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: TaskRequest) => taskService.createTask(workspaceId, data),
        onSuccess: (newTask) => {
            queryClient.setQueryData<TaskResponse[]>(
                taskKeys.list(workspaceId),
                (oldTasks) => {
                    if (!oldTasks) return [newTask];
                    if (oldTasks.some(t => t.id === newTask.id)) return oldTasks;
                    return [...oldTasks, newTask];
                }
            );
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useUpdateTask(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ taskId, data }: { taskId: string; data: TaskRequest }) =>
            taskService.updateTask(workspaceId, taskId, data),
        onSuccess: (updatedTask) => {
            queryClient.setQueryData<TaskResponse[]>(
                taskKeys.list(workspaceId),
                (oldTasks) => oldTasks ? oldTasks.map(t => t.id === updatedTask.id ? updatedTask : t) : oldTasks
            );
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] });
        },
    });
}

export function useDeleteTask(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: withUndo<string>((taskId) => taskService.deleteTask(workspaceId, taskId), () => i18n.t("tasks.deletedToast")),
        onMutate: async (taskId: string) => {
            await queryClient.cancelQueries({queryKey: taskKeys.list(workspaceId)});
            const previousTasks = queryClient.getQueryData<TaskResponse[]>(taskKeys.list(workspaceId));

            if (previousTasks) {
                queryClient.setQueryData<TaskResponse[]>(taskKeys.list(workspaceId), previousTasks.filter(t => t.id !== taskId));
            }
            return {previousTasks};
        },
        onError: (err, _taskId, context) => {
            if (context?.previousTasks) {
                queryClient.setQueryData(taskKeys.list(workspaceId), context.previousTasks);
            }
            if (err.message !== "UNDO_ACTION") {
                toast.error(i18n.t("tasks.failedDelete"));
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview']});
        }
    });
}

export function useDeleteBulkTasks(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: withUndo<string[]>((taskIds) => taskService.deleteTasksBulk(workspaceId, taskIds), () => i18n.t("tasks.clearedToast")),
        onMutate: async (taskIds: string[]) => {
            await queryClient.cancelQueries({queryKey: taskKeys.list(workspaceId)});
            const previousTasks = queryClient.getQueryData<TaskResponse[]>(taskKeys.list(workspaceId));

            if (previousTasks) {
                const deletedSet = new Set(taskIds);
                queryClient.setQueryData<TaskResponse[]>(taskKeys.list(workspaceId), previousTasks.filter(t => !deletedSet.has(t.id)));
            }
            return {previousTasks};
        },
        onError: (err, _taskIds, context) => {
            if (context?.previousTasks) {
                queryClient.setQueryData(taskKeys.list(workspaceId), context.previousTasks);
            }
            if (err.message !== "UNDO_ACTION") {
                toast.error(i18n.t("tasks.failedClear"));
            }
        },
        onSettled: () => {
            queryClient.invalidateQueries({queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'overview']});
        }
    });
}
