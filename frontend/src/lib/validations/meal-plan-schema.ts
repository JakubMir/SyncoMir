import { z } from "zod";

export const mealPlanSchema = z.object({
    dates: z.array(z.date()).min(1, "Select at least one date"),
    recipeId: z.uuid("Invalid recipe ID").nullable().optional(),
    customName: z.string().trim().max(100, "Name is too long").nullable().optional(),
}).refine(data => !!data.recipeId || (!!data.customName && data.customName.length >= 1), {
    message: "Select a recipe or enter a custom meal name",
    path: ["customName"],
});

export type MealPlanFormValues = z.infer<typeof mealPlanSchema>;