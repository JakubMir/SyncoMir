import { z } from "zod";
import i18n from "@/i18n";

export const recipeIngredientSchema = z.object({
    name: z.string().trim()
        .min(1, { error: () => i18n.t("validation.ingredientNameRequired") })
        .max(50, { error: () => i18n.t("validation.nameTooLong") }),
    amount: z.string().trim().max(50, { error: () => i18n.t("validation.amountTooLong") }).optional().nullable(),
});

export const recipeSchema = z.object({
    name: z.string().trim()
        .min(1, { error: () => i18n.t("validation.recipeNameRequired") })
        .max(50, { error: () => i18n.t("validation.nameTooLong") }),
    ingredients: z
        .array(recipeIngredientSchema)
        .max(50, { error: () => i18n.t("validation.maxIngredients") }),
});

export type RecipeFormValues = z.infer<typeof recipeSchema>;