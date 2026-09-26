import type { ObjectResponse } from "@/types/api/ObjectResponse";
import type { ArrayResponse } from "@/types/api/ArrayResponse";
import api from "@/api/api.ts";
import type {TaskRequest, TaskResponse} from "@/types";

export const taskService = {
    getWorkspaceTasks: async (workspaceId: string): Promise<TaskResponse[]> => {
        const response = await api.get<ArrayResponse<TaskResponse>>(`/tasks/${workspaceId}`);
        return response.data.data;
    },

    createTask: async (workspaceId: string, data: TaskRequest): Promise<TaskResponse> => {
        const response = await api.post<ObjectResponse<TaskResponse>>(`/tasks/${workspaceId}/create`, data);
        return response.data.data;
    },

    updateTask: async (workspaceId: string, taskId: string, data: TaskRequest): Promise<TaskResponse> => {
        const response = await api.patch<ObjectResponse<TaskResponse>>(`/tasks/${workspaceId}/${taskId}`, data);
        return response.data.data;
    },

    toggleTaskCompletion: async (workspaceId: string, taskId: string): Promise<TaskResponse> => {
        const response = await api.patch<ObjectResponse<TaskResponse>>(`/tasks/${workspaceId}/${taskId}/toggle`);
        return response.data.data;
    },

    completeAll: async (workspaceId: string, completed = true): Promise<void> => {
        await api.patch(`/tasks/${workspaceId}/complete-all`, null, { params: { completed } });
    },

    deleteTask: async (workspaceId: string, taskId: string) => {
        await api.delete(`/tasks/${workspaceId}/${taskId}`);
    },

    deleteTasksBulk: async (workspaceId: string, taskIds: string[]) => {
        await api.delete(`/tasks/${workspaceId}/bulk`, {
            data: { taskIds }
        });
    }
};