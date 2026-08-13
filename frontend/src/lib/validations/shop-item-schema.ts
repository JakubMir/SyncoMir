import { z } from "zod";

export const shopItemSchema = z.object({
    title: z.string().trim()
        .min(1, "Name can't be empty")
        .max(50, "Name is too long"),

    description: z.string().trim()
        .max(100, "Description is too long")
        .optional()
        .nullable(),

    isBought: z.boolean(),

    position: z.number().optional().nullable(),
});

export type ShopItemValues = z.infer<typeof shopItemSchema>;