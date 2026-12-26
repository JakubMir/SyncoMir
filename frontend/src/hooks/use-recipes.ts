import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { recipeService } from "@/services/recipeService";
import type { RecipeRequest } from "@/types";
import { shopItemKeys } from "@/hooks/use-shop-items";
import { workspaceKeys } from "@/hooks/use-workspaces";
import {mealKeys} from "@/hooks/use-meals.ts";
import { isValidUuid } from "@/lib/utils";

export const recipeKeys = {
    all: ["recipes"] as const,
    detail: (id: string) => [...recipeKeys.all, id] as const,
};

export function useRecipes() {
    return useQuery({
        queryKey: recipeKeys.all,
        queryFn: () => recipeService.getUserRecipes(),
    });
}

export function useRecipe(recipeId: string | null | undefined) {
    return useQuery({
        queryKey: recipeKeys.detail(recipeId!),
        queryFn: () => recipeService.getRecipeById(recipeId!),
        enabled: isValidUuid(recipeId),
    });
}

export function useCreateRecipe() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (data: RecipeRequest) => recipeService.createRecipe(data),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: recipeKeys.all });
        },
    });
}

export function useUpdateRecipe() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ recipeId, data }: { recipeId: string; data: RecipeRequest }) =>
            recipeService.updateRecipe(recipeId, data),
        onSuccess: (_, { recipeId }) => {
            queryClient.invalidateQueries({ queryKey: recipeKeys.all });
            queryClient.invalidateQueries({ queryKey: recipeKeys.detail(recipeId) });
            queryClient.invalidateQueries({ queryKey: mealKeys.all });
        },
    });
}

export function useDeleteRecipe() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (recipeId: string) => recipeService.deleteRecipe(recipeId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: recipeKeys.all });
            queryClient.invalidateQueries({ queryKey: mealKeys.all });
        },
    });
}

export function useImportRecipeToShopList(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (recipeId: string) => recipeService.importRecipeToShopList(workspaceId, recipeId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: shopItemKeys.list(workspaceId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(workspaceId) });
        },
    });
}

export function useImportRecipeToWorkspace() {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: ({ workspaceId, recipeId }: { workspaceId: string; recipeId: string }) =>
            recipeService.importRecipeToShopList(workspaceId, recipeId),
        onSuccess: (_data, { workspaceId }) => {
            queryClient.invalidateQueries({ queryKey: shopItemKeys.list(workspaceId) });
            queryClient.invalidateQueries({ queryKey: workspaceKeys.overview(workspaceId) });
        },
    });
}

export function useCloneRecipe(workspaceId: string) {
    const queryClient = useQueryClient();
    return useMutation({
        mutationFn: (recipeId: string) => recipeService.cloneRecipe(workspaceId, recipeId),
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: recipeKeys.all });
        },
    });
}