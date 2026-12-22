import { z } from "zod";
import i18n from "@/i18n";

export const updateProfileSchema = z.object({
    name: z
        .string()
        .trim()
        .min(2, { error: () => i18n.t("validation.nameMin2") })
        .max(50, { error: () => i18n.t("validation.nameMax50") }),
    email: z.email({ error: () => i18n.t("validation.invalidEmail") }).trim(),
});

export type UpdateProfileValues = z.infer<typeof updateProfileSchema>;

export const changePasswordSchema = z
    .object({
        oldPassword: z.string().min(1, { error: () => i18n.t("validation.currentPasswordRequired") }),
        newPassword: z
            .string()
            .min(6, { error: () => i18n.t("validation.passwordMin6") })
            .max(72, { error: () => i18n.t("validation.passwordMax72") })
            .regex(/^\S+$/, { error: () => i18n.t("validation.passwordNoSpaces") }),
        confirmPassword: z.string().min(1, { error: () => i18n.t("validation.confirmPasswordRequired") }),
    })
    .refine((data) => data.newPassword === data.confirmPassword, {
        error: () => i18n.t("validation.passwordsMismatch"),
        path: ["confirmPassword"],
    })
    .refine((data) => data.oldPassword !== data.newPassword, {
        error: () => i18n.t("validation.newPasswordMustDiffer"),
        path: ["newPassword"],
    });

export type ChangePasswordValues = z.infer<typeof changePasswordSchema>;
