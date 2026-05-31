// TODO workspaceService

import type {Workspace} from "@/types";
import type {CreateWorkspaceRequest} from "@/types/api/workspace/CreateWorkspaceRequest.ts";
import api from "@/api/api.ts";
import type {ArrayResponse} from "@/types/api/ArrayResponse.ts";

export const workspaceService = {
    createWorkspace: async(workspace: CreateWorkspaceRequest): Promise<Workspace> => {
        const response = await api.post('workspaces/create', workspace);
        return response.data
    },

    getWorkspaces: async (): Promise<Workspace[]> => {
        const response = await api.get<ArrayResponse<Workspace>>('/workspaces/mine');
        return response.data.data;
    }
}