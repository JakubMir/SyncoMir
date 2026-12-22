import * as z from "zod";
import i18n from "@/i18n";

export const passwordResetSchema = z.object({
    newPassword: z.string()
        .min(6, { error: () => i18n.t("validation.passwordMin6") })
        .max(72, { error: () => i18n.t("validation.passwordMax72") })
        .regex(/^\S+$/, { error: () => i18n.t("validation.passwordNoSpaces") }),
    confirmPassword: z.string()
        .min(1, { error: () => i18n.t("validation.confirmPasswordRequired") })
        .max(72, { error: () => i18n.t("validation.passwordMax72") })
        .regex(/^\S+$/, { error: () => i18n.t("validation.passwordNoSpaces") }),
}).refine((data) => data.newPassword === data.confirmPassword, {
    error: () => i18n.t("validation.passwordsMismatch"), path: ["confirmPassword"],
});

export type PasswordResetValues = z.infer<typeof passwordResetSchema>;