import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { workspaceService } from '@/services/workspaceService';
import type { WorkspaceValues } from "@/lib/validations/workspace-schema.ts";
import { useAuthStore } from "@/store/authStore.ts";
import { taskKeys } from "@/hooks/use-tasks.ts";
import { isValidUuid } from "@/lib/utils";
import {format} from "date-fns";

export const WORKSPACES_QUERY_KEY = ['workspaces'];

export const overviewKeys = {
    detail: (workspaceId: string) => [...WORKSPACES_QUERY_KEY, workspaceId, 'overview'] as const,
};

export function useWorkspaces() {
    const { user } = useAuthStore();
    return useQuery({
        queryKey: [...WORKSPACES_QUERY_KEY, user?.id],
        queryFn: () => workspaceService.getWorkspaces(),
        enabled: !!user?.id
    });
}

export function useWorkspace(id: string | undefined) {
    return useQuery({
        queryKey: [...WORKSPACES_QUERY_KEY, id],
        queryFn: () => workspaceService.getWorkspace(id!),
        enabled: !!id,
    });
}

export function useWorkspaceOverview(workspaceId: string | undefined) {
    return useQuery({
        queryKey: overviewKeys.detail(workspaceId!),
        queryFn: () => {
            const clientDate = format(new Date(), "yyyy-MM-dd");
            return workspaceService.getOverview(workspaceId!, clientDate);
        },
        enabled: isValidUuid(workspaceId),
    });
}

export function useCreateWorkspace() {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();
    return useMutation({
        mutationFn: (values: WorkspaceValues) => workspaceService.createWorkspace(values),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, user?.id] });
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
        },
    });
}

export function useUpdateWorkspace(workspaceId: string) {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();
    return useMutation({
        mutationFn: (data: WorkspaceValues) => workspaceService.updateWorkspace(workspaceId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId] });
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, user?.id] });
        }
    });
}

export function useWorkspaceMembers(workspaceId: string | undefined) {
    return useQuery({
        queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'members'],
        queryFn: () => workspaceService.getWorkspaceMembers(workspaceId!),
        enabled: !!workspaceId,
    });
}

export function useAddMembers(workspaceId: string) {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();
    return useMutation({
        mutationFn: (emails: string[]) => workspaceService.addMembers(workspaceId, emails),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'members'] });
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, user?.id] });
        }
    });
}

export function useRemoveMembers(workspaceId: string) {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    return useMutation({
        mutationFn: (emails: string[]) => workspaceService.removeMembers(workspaceId, emails),
        onSuccess: (_, emailsRemoved) => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId, 'members'] });
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, user?.id] });
            if (user?.email && emailsRemoved.includes(user.email)) {
                queryClient.removeQueries({ queryKey: taskKeys.list(workspaceId) });
                queryClient.removeQueries({ queryKey: ['workspace', workspaceId] });
            }
        }
    });
}

export function useChangeOwner(workspaceId: string) {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    return useMutation({
        mutationFn: (newOwnerId: string) => workspaceService.changeOwner(workspaceId, newOwnerId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, workspaceId] });
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, user?.id] });
        }
    });
}

export function useDeleteWorkspace() {
    const queryClient = useQueryClient();
    const { user } = useAuthStore();

    return useMutation({
        mutationFn: (id: string) => workspaceService.deleteWorkspace(id),
        onSuccess: (_, workspaceId) => {
            queryClient.invalidateQueries({ queryKey: [...WORKSPACES_QUERY_KEY, user?.id] });
            queryClient.removeQueries({ queryKey: ['workspace', workspaceId] });
            queryClient.removeQueries({ queryKey: taskKeys.list(workspaceId) });
        }
    });
}