import { z } from "zod";
import i18n from "@/i18n";

export const mealPlanSchema = z.object({
    dates: z.array(z.date()).min(1, { error: () => i18n.t("validation.selectAtLeastOneDate") }),
    recipeId: z.uuid({ error: () => i18n.t("validation.invalidRecipeId") }).nullable().optional(),
    customName: z.string().trim().max(100, { error: () => i18n.t("validation.nameTooLong") }).nullable().optional(),
}).refine(data => !!data.recipeId || (!!data.customName && data.customName.length >= 1), {
    error: () => i18n.t("validation.selectRecipeOrMealName"),
    path: ["customName"],
});

export type MealPlanFormValues = z.infer<typeof mealPlanSchema>;