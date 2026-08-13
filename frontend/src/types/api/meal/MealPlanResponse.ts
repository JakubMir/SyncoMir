export interface MealPlanResponse {
    id: string;
    date: string;
    customName?: string | null;
    createdAt: string;
    recipe?: {
        id: string;
        name: string;
    } | null;
}

export type MealPlan = Omit<MealPlanResponse, "createdAt">