import {z} from "zod";

export const taskSchema = z.object({
    title: z.string().trim()
        .min(2, "Name must have 2+ chars")
        .max(50, "Name is too long"),

    description: z.string().trim()
        .max(100, "Description is too long")
        .optional()
        .nullable(),

    dueDate: z.string().optional().nullable(),

    assigneeId: z.string().uuid("Invalid user ID").optional().nullable(),

    completed: z.boolean()
});


export type TaskValues = z.infer<typeof taskSchema>;