import { useQuery } from '@tanstack/react-query';
import { workspaceService } from '@/services/workspaceService';

export const WORKSPACES_QUERY_KEY = ['workspaces'];

export function useWorkspaces() {
    return useQuery({
        queryKey: WORKSPACES_QUERY_KEY,
        queryFn: () => workspaceService.getWorkspaces(),
    });
}