import {useMutation, useQuery, useQueryClient} from '@tanstack/react-query';
import { workspaceService } from '@/services/workspaceService';
import type {WorkspaceValues} from "@/lib/validations/workspace-schema.ts";

export const WORKSPACES_QUERY_KEY = ['workspaces'];

export function useWorkspaces() {
    return useQuery({
        queryKey: WORKSPACES_QUERY_KEY,
        queryFn: () => workspaceService.getWorkspaces(),
    });
}

export function useWorkspace(id: string | undefined) {
    return useQuery({
        queryKey: [...WORKSPACES_QUERY_KEY, id],
        queryFn: () => workspaceService.getWorkspace(id!),
        enabled: !!id,
    });
}

export function useUpdateWorkspace(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: WorkspaceValues) => workspaceService.updateWorkspace(workspaceId, data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY });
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

export function useDeleteWorkspace() {
    const queryClient = useQueryClient();

    return useMutation({
        mutationFn: (id: string) => workspaceService.deleteWorkspace(id),
        onSuccess: () => {
            // GC will auto remove deleted workspace from memory
            queryClient.invalidateQueries({ queryKey: WORKSPACES_QUERY_KEY, exact: true });
        }
    });
}