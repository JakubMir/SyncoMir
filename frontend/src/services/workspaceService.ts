// TODO workspaceService

import type {Workspace} from "@/types";
import axios from "@/api/axios.ts";

export const workspaceService = {
    createWorkspace: async(workspace: Workspace): Promise<Workspace> => {
        const response = await axios.post('workspaces/create', workspace);
        return response.data
    }
}