import * as z from "zod";
import i18n from "@/i18n";

export const workspaceSchema = z.object({
    name: z.string().trim()
        .min(1, { error: () => i18n.t("validation.nameEmpty") })
        .max(50, { error: () => i18n.t("validation.nameTooLong") }),
    icon: z.string(),
    color: z.string(),
})

export type WorkspaceValues = z.infer<typeof workspaceSchema>;