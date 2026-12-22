import { z } from "zod";
import i18n from "@/i18n";

export const shopItemSchema = z.object({
    title: z.string().trim()
        .min(1, { error: () => i18n.t("validation.nameEmpty") })
        .max(50, { error: () => i18n.t("validation.nameTooLong") }),

    description: z.string().trim()
        .max(100, { error: () => i18n.t("validation.descriptionTooLong") })
        .optional()
        .nullable(),

    isBought: z.boolean(),

    position: z.number().optional().nullable(),
});

export type ShopItemValues = z.infer<typeof shopItemSchema>;