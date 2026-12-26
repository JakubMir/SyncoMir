import * as z from "zod";
import i18n from "@/i18n";

export const groupSchema = z.object({
    name: z.string().trim()
        .min(1, { error: () => i18n.t("validation.nameEmpty") })
        .max(50, { error: () => i18n.t("validation.nameTooLong") }),
    icon: z.string(),
    color: z.string(),
    shared: z.boolean(),
    workspaceIds: z.array(z.string())
        .min(2, { error: () => i18n.t("groups.validationMinWorkspaces") })
        .max(10, { error: () => i18n.t("groups.validationMaxWorkspaces") }),
});

export type GroupValues = z.infer<typeof groupSchema>;
