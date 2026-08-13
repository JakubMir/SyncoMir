import { z } from "zod";

export const recipeIngredientSchema = z.object({
    name: z.string().trim().min(1, "Ingredient name is required").max(50, "Name is too long"),
    amount: z.string().trim().max(50, "Amount is too long").optional().nullable(),
});

export const recipeSchema = z.object({
    name: z.string().trim().min(1, "Recipe name is required").max(50, "Name is too long"),
    ingredients: z
        .array(recipeIngredientSchema)
        .max(50, "Recipe cannot have more than 50 ingredients"),
});

export type RecipeFormValues = z.infer<typeof recipeSchema>;