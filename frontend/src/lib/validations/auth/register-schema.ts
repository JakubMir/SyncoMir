import * as z from "zod";
import i18n from "@/i18n";

export const registerSchema = z.object({
    email: z.email({ error: () => i18n.t("validation.invalidEmail") }),
    name: z.string()
        .min(2, { error: () => i18n.t("validation.nameMin2") })
        .max(50, { error: () => i18n.t("validation.nameMax50") }),
    password: z.string()
        .min(6, { error: () => i18n.t("validation.passwordMin6") })
        .max(72, { error: () => i18n.t("validation.passwordMax72") })
        .regex(/^\S+$/, { error: () => i18n.t("validation.passwordNoSpaces") }),
    confirmPassword: z.string()
        .min(1, { error: () => i18n.t("validation.confirmPasswordRequired") })
        .max(72, { error: () => i18n.t("validation.passwordMax72") })
        .regex(/^\S+$/, { error: () => i18n.t("validation.passwordNoSpaces") }),
}).refine((data) => data.password === data.confirmPassword, {
    error: () => i18n.t("validation.passwordsMismatch"), path: ["confirmPassword"],
});

export type RegisterValues = z.infer<typeof registerSchema>;