export interface TaskResponse {
    id: string;
    title: string;
    description?: string | null;
    completed: boolean;
    dueDate?: string | null;
    assignee?: AssigneeDto | null;
    createdAt: string;
}

interface AssigneeDto {
    id: string;
    name: string;
}