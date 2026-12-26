export interface WorkspaceGroupRequest {
    name: string;
    icon: string;
    color: string;
    shared: boolean;
    workspaceIds: string[];
}
