import * as z from "zod";

export const workspaceSchema = z.object({
    name: z.string().min(1, "Name cannot be empty")
        .max(50, "Name is too long"),
    icon: z.string().default("HOME"),
    color: z.string().default("INDIGO"),
})

export type WorkspaceValues = z.infer<typeof workspaceSchema>;