import * as z from "zod";

export const registerSchema = z.object({
    email: z.email("Invalid email format"),
    name: z.string().min(2, "Name is required").max(50),
    password: z.string().min(6, "Password must have at least 6 characters").max(20).regex(/^\S+$/, "Password cannot contain spaces"),
    confirmPassword: z.string().min(1, "Please confirm your password").max(20).regex(/^\S+$/, "Password cannot contain spaces"),
}).refine((data) => data.password === data.confirmPassword, {
    message: "Passwords must match", path: ["confirmPassword"],
});

export type RegisterValues = z.infer<typeof registerSchema>;