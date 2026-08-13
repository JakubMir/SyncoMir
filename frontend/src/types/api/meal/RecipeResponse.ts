export interface RecipeIngredientResponse {
    id: string;
    name: string;
    amount?: string | null;
}

export interface RecipeAuthorDto {
    id: string;
    name: string;
}

export interface RecipeResponse {
    id: string;
    name: string;
    author: RecipeAuthorDto;
    ingredients: RecipeIngredientResponse[];
    createdAt: string;
}