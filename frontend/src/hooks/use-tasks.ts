import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { taskService } from '@/services/taskService';
import type {TaskRequest, TaskResponse} from "@/types";
import {isValidUuid} from "@/lib/utils.ts";
import {WORKSPACES_QUERY_KEY} from "@/hooks/use-workspaces.ts";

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
        const dateA = new Date(a.dueDate).getTime();
        const dateB = new Date(b.dueDate).getTime();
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
        },
    });
}

export function useDeleteTask(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (taskId: string) => taskService.deleteTask(workspaceId, taskId),
        onSuccess: (_, taskId) => {
            queryClient.setQueryData<TaskResponse[]>(
                taskKeys.list(workspaceId),
                (oldTasks) => oldTasks ? oldTasks.filter(t => t.id !== taskId) : oldTasks
            );
        },
    });
}

export function useDeleteBulkTasks(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (taskIds: string[]) => taskService.deleteTasksBulk(workspaceId, taskIds),
        onSuccess: (_, taskIds) => {
            queryClient.setQueryData<TaskResponse[]>(
                taskKeys.list(workspaceId),
                (oldTasks) => oldTasks ? oldTasks.filter(t => !taskIds.includes(t.id)) : oldTasks
            );
        },
    });
}
