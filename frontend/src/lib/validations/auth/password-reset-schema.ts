import * as z from "zod";

export const passwordResetSchema = z.object({
    newPassword: z.string().min(6, "Password must have at least 6 characters").max(72).regex(/^\S+$/, "Password cannot contain spaces"),
    confirmPassword: z.string().min(1, "Please confirm your password").max(72).regex(/^\S+$/, "Password cannot contain spaces"),
}).refine((data) => data.newPassword === data.confirmPassword, {
    message: "Passwords must match", path: ["confirmPassword"],
});

export type PasswordResetValues = z.infer<typeof passwordResetSchema>;