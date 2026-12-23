export interface Workspace {
    id: string;
    name: string;
    ownerId: string;
    memberCount?: number;
    icon: string;
    color: string;
    createdAt: string;
    userIds: string[];
}