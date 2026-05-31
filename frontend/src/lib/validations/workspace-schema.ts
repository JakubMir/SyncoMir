import * as z from "zod";

export const workspaceSchema = z.object({
    name: z.string().min(1, "Name cannot be empty")
        .max(50, "Name is too long"),
    icon: z.string(),
    color: z.string(),
})

export type WorkspaceValues = z.infer<typeof workspaceSchema>;