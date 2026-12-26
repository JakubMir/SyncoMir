import api from "@/api/api.ts";
import type { ArrayResponse } from "@/types/api/ArrayResponse.ts";
import type { ObjectResponse } from "@/types/api/ObjectResponse.ts";
import type { WorkspaceGroup, WorkspaceGroupRequest } from "@/types";

export const groupService = {
    getGroups: async (): Promise<WorkspaceGroup[]> => {
        const response = await api.get<ArrayResponse<WorkspaceGroup>>("/groups");
        return response.data.data;
    },

    getGroup: async (groupId: string): Promise<WorkspaceGroup> => {
        const response = await api.get<ObjectResponse<WorkspaceGroup>>(`/groups/${groupId}`);
        return response.data.data;
    },

    createGroup: async (data: WorkspaceGroupRequest): Promise<WorkspaceGroup> => {
        const response = await api.post<ObjectResponse<WorkspaceGroup>>("/groups/create", data);
        return response.data.data;
    },

    updateGroup: async (groupId: string, data: WorkspaceGroupRequest): Promise<WorkspaceGroup> => {
        const response = await api.put<ObjectResponse<WorkspaceGroup>>(`/groups/${groupId}`, data);
        return response.data.data;
    },

    deleteGroup: async (groupId: string): Promise<void> => {
        await api.delete(`/groups/${groupId}`);
    },
};
