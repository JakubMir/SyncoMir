import * as z from "zod";
import i18n from "@/i18n";

export const requestResetSchema = z.object({
    email: z.email({ error: () => i18n.t("validation.invalidEmail") })
})

export type RequestResetValues = z.infer<typeof requestResetSchema>;