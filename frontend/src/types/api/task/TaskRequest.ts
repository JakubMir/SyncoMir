export interface TaskRequest {
    title: string;
    description?: string | null;
    dueDate?: string | null;
    assigneeId?: string | null;
    completed: boolean;
}