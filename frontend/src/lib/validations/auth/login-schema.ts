import * as z from "zod";
import i18n from "@/i18n";


export const loginSchema = z.object({
    email: z.email({ error: () => i18n.t("validation.invalidEmail") }),
    password: z.string()
        .min(6, { error: () => i18n.t("validation.passwordMin6") })
        .max(72, { error: () => i18n.t("validation.passwordMax72") })
        .regex(/^\S+$/, { error: () => i18n.t("validation.passwordNoSpaces") }),
    remember: z.boolean()
});

export type LoginValues = z.infer<typeof loginSchema>;