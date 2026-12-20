import type {Workspace} from "@/types";
import type {CreateWorkspaceRequest} from "@/types/api/workspace/CreateWorkspaceRequest.ts";
import api from "@/api/api.ts";
import type {ArrayResponse} from "@/types/api/ArrayResponse.ts";
import type {ObjectResponse} from "@/types/api/ObjectResponse.ts";
import type {WorkspaceValues} from "@/lib/validations/workspace-schema.ts";
import type {WorkspaceMemberResponse} from "@/types/api/workspace/WorkspaceMemberResponse.ts";
import type {WorkspaceOverviewResponse} from "@/types/api/workspace/WorkspaceOverviewResponse.ts";

export const workspaceService = {
    createWorkspace: async(workspace: CreateWorkspaceRequest): Promise<Workspace> => {
        const response = await api.post<ObjectResponse<Workspace>>('/workspaces/create', workspace);
        return response.data.data;
    },

    getWorkspaces: async (): Promise<Workspace[]> => {
        const response = await api.get<ArrayResponse<Workspace>>('/workspaces/mine');
        return response.data.data;
    },

    getWorkspace: async(id: string): Promise<Workspace> => {
        const response = await api.get<ObjectResponse<Workspace>>(`/workspaces/${id}`);
        return response.data.data;
    },

    getOverview: async (workspaceId: string, clientDate: string): Promise<WorkspaceOverviewResponse> => {
        const response = await api.get<ObjectResponse<WorkspaceOverviewResponse>>(
            `/workspaces/${workspaceId}/overview`,
            { params: { clientDate } }
        );
        return response.data.data;
    },

    updateWorkspace: async (id: string, data: WorkspaceValues): Promise<Workspace> => {
        const response = await api.patch<ObjectResponse<Workspace>>(`/workspaces/${id}`, data);
        return response.data.data;
    },

    getWorkspaceMembers: async (id: string): Promise<WorkspaceMemberResponse[]> => {
        const response = await api.get<ArrayResponse<WorkspaceMemberResponse>>(`/workspaces/${id}/members`);
        return response.data.data;
    },

    addMembers: async (id: string, emails: string[]): Promise<void> => {
        await api.post(`/workspaces/${id}/members`, { emails });
    },

    removeMembers: async (id: string, emails: string[]): Promise<void> => {
        await api.patch(`/workspaces/${id}/members`, { emails });
    },

    changeOwner: async (id: string, newOwnerId: string): Promise<void> => {
        await api.patch(`/workspaces/${id}/owner`, { newOwnerId });
    },

    deleteWorkspace: async(id: string) => {
        await api.delete(`/workspaces/${id}`)
    }
}