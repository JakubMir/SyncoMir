import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workspaceService } from '@/services/workspaceService';
import type { WorkspaceValues } from "@/lib/validations/workspace-schema.ts";
import { useAuthStore } from "@/store/authStore.ts";
import { taskKeys } from "@/hooks/use-tasks.ts";
import { shopItemKeys } from "@/hooks/use-shop-items.ts";
import { mealKeys } from "@/hooks/use-meals.ts";
import { isValidUuid } from "@/lib/utils";
import {format} from "date-fns";
import type {Workspace} from "@/types";

export const WORKSPACES_QUERY_KEY = ['workspaces'] as const;

export const workspaceKeys = {
    all: WORKSPACES_QUERY_KEY,
    list: (userId: string | undefined) => [...WORKSPACES_QUERY_KEY, userId] as const,
    detail: (workspaceId: string) => [...WORKSPACES_QUERY_KEY, workspaceId] as const,
    members: (workspaceId: string) => [...WORKSPACES_QUERY_KEY, workspaceId, 'members'] as const,
    overview: (workspaceId: string) => [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] as const,
};

export const overviewKeys = {
    detail: (workspaceId: string) => workspaceKeys.overview(workspaceId),
};

export function useWorkspaces() {
    const userId = useAuthStore((state) => state.user?.id);
    return useQuery({
        queryKey: workspaceKeys.list(userId),
        queryFn: () => workspaceService.getWorkspaces(),
        enabled: !!userId
    });
}

export function useWorkspace(id: string | undefined) {
    return useQuery({
        queryKey: workspaceKeys.detail(id ?? ''),
        queryFn: () => workspaceService.getWorkspace(id!),
        enabled: isValidUuid(id),
    });
}

export function useWorkspaceOverview(workspaceId: string | undefined) {
    return useQuery({
        queryKey: overviewKeys.detail(workspaceId ?? ''),
        queryFn: () => {
            const clientDate = format(new Date(), "yyyy-MM-dd");
            return workspaceService.getOverview(workspaceId!, clientDate);
        },
        enabled: isValidUuid(workspaceId),
    });
}

export function useCreateWorkspace() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (values: WorkspaceValues) => workspaceService.createWorkspace(values),
        onSuccess: () => {
            const userId = useAuthStore.getState().user?.id;
            queryClient.invalidateQueries({ queryKey: workspaceKeys.list(userId) });
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
        },
    });
}

export function useUpdateWorkspace(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: WorkspaceValues) => workspaceService.updateWorkspace(workspaceId, data),
        onSuccess: () => {
            const userId = useAuthStore.getState().user?.id;
            queryClient.invalidateQueries({ queryKey: workspaceKeys.detail(workspaceId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.list(userId) });
        }
    });
}

export function useWorkspaceMembers(workspaceId: string | undefined) {
    return useQuery({
        queryKey: workspaceKeys.members(workspaceId ?? ''),
        queryFn: () => workspaceService.getWorkspaceMembers(workspaceId!),
        enabled: isValidUuid(workspaceId),
    });
}

export function useAddMembers(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (emails: string[]) => workspaceService.addMembers(workspaceId, emails),
        onSuccess: () => {
            const userId = useAuthStore.getState().user?.id;
            queryClient.invalidateQueries({ queryKey: workspaceKeys.members(workspaceId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.list(userId) });
        }
    });
}

export function useRemoveMembers(workspaceId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (emails: string[]) => workspaceService.removeMembers(workspaceId, emails),
        onSuccess: (_, emailsRemoved) => {
            const user = useAuthStore.getState().user;
            queryClient.invalidateQueries({ queryKey: workspaceKeys.members(workspaceId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.list(user?.id) });
            if (user?.email && emailsRemoved.includes(user.email)) {
                queryClient.removeQueries({ queryKey: workspaceKeys.detail(workspaceId) });
                queryClient.removeQueries({ queryKey: taskKeys.list(workspaceId) });
                queryClient.removeQueries({ queryKey: shopItemKeys.list(workspaceId) });
                queryClient.removeQueries({ queryKey: mealKeys.list(workspaceId) });
                queryClient.removeQueries({ queryKey: workspaceKeys.overview(workspaceId) });
            }
        }
    });
}

export function useChangeOwner(workspaceId: string) {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (newOwnerId: string) => workspaceService.changeOwner(workspaceId, newOwnerId),
        onSuccess: () => {
            const userId = useAuthStore.getState().user?.id;
            queryClient.invalidateQueries({ queryKey: workspaceKeys.detail(workspaceId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.list(userId) });
        }
    });
}

export function useDeleteWorkspace() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => workspaceService.deleteWorkspace(id),
        onSuccess: (_, workspaceId) => {
            const userId = useAuthStore.getState().user?.id;
            queryClient.setQueryData<Workspace[]>(
                workspaceKeys.list(userId),
                (oldWorkspaces) => oldWorkspaces ? oldWorkspaces.filter(ws => ws.id !== workspaceId) : []
            );
            queryClient.removeQueries({ queryKey: workspaceKeys.detail(workspaceId) });
            queryClient.removeQueries({ queryKey: taskKeys.list(workspaceId) });
            queryClient.removeQueries({ queryKey: shopItemKeys.list(workspaceId) });
            queryClient.removeQueries({ queryKey: mealKeys.list(workspaceId) });
            queryClient.removeQueries({ queryKey: workspaceKeys.overview(workspaceId) });
        }
    });
}