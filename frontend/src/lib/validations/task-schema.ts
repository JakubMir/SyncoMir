import {z} from "zod";
import i18n from "@/i18n";

export const taskSchema = z.object({
    title: z.string().trim()
        .min(1, { error: () => i18n.t("validation.nameEmpty") })
        .max(50, { error: () => i18n.t("validation.nameTooLong") }),

    description: z.string().trim()
        .max(100, { error: () => i18n.t("validation.descriptionTooLong") })
        .optional()
        .nullable(),

    dueDate: z.string().optional().nullable(),

    assigneeId: z.uuid({ error: () => i18n.t("validation.invalidUserId") }).optional().nullable(),

    completed: z.boolean()
});


export type TaskValues = z.infer<typeof taskSchema>;