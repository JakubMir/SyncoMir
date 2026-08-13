export interface MealPlanRequest {
    dates: string[];
    recipeId?: string | null;
    customName?: string | null;
}