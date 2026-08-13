import api from "@/api/api";
import type { ArrayResponse } from "@/types/api/ArrayResponse";
import type { ObjectResponse } from "@/types/api/ObjectResponse";
import type { RecipeRequest, RecipeResponse } from "@/types";

export const recipeService = {
    getUserRecipes: async (): Promise<RecipeResponse[]> => {
        const response = await api.get<ArrayResponse<RecipeResponse>>("/meals/recipes");
        return response.data.data;
    },

    getRecipeById: async (recipeId: string): Promise<RecipeResponse> => {
        const response = await api.get<ObjectResponse<RecipeResponse>>(`/meals/recipes/${recipeId}`);
        return response.data.data;
    },

    createRecipe: async (data: RecipeRequest): Promise<RecipeResponse> => {
        const response = await api.post<ObjectResponse<RecipeResponse>>("/meals/recipes", data);
        return response.data.data;
    },

    updateRecipe: async (recipeId: string, data: RecipeRequest): Promise<RecipeResponse> => {
        const response = await api.put<ObjectResponse<RecipeResponse>>(`/meals/recipes/${recipeId}`, data);
        return response.data.data;
    },

    deleteRecipe: async (recipeId: string): Promise<void> => {
        await api.delete(`/meals/recipes/${recipeId}`);
    },

    importRecipeToShopList: async (workspaceId: string, recipeId: string): Promise<void> => {
        await api.post(`/meals/workspaces/${workspaceId}/import-recipe/${recipeId}`);
    },

    cloneRecipe: async (workspaceId: string, recipeId: string): Promise<RecipeResponse> => {
        const response = await api.post<ObjectResponse<RecipeResponse>>(
            `/meals/workspaces/${workspaceId}/clone-recipe/${recipeId}`
        );
        return response.data.data;
    }
};