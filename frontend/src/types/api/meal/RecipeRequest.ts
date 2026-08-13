export interface RecipeIngredientDto {
    name: string;
    amount?: string | null;
}

export interface RecipeRequest {
    name: string;
    ingredients: RecipeIngredientDto[];
}