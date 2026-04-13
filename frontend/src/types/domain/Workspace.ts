export interface Workspace {
    id: string;
    name: string;
    ownerId: string;
    icon?: string;
    color?: string;
    userIds: string[];
}