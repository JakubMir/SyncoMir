import type { Workspace } from "@/types/domain/Workspace.ts";

export interface WorkspaceGroup {
    id: string;
    name: string;
    icon: string;
    color: string;
    ownerId: string;
    shared: boolean;
    createdAt: string;
    workspaces: Workspace[];
}

export interface AggregatedItem<T> {
    item: T;
    workspace: Workspace;
}
