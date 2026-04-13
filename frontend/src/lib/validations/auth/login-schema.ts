import * as z from "zod";


export const loginSchema = z.object({
    email: z.email("Invalid email"),
    password: z.string().min(6, "Password must have at least 6 characters").max(20).regex(/^\S+$/, "Password cannot contain spaces"),
    remember: z.boolean()
});

export type LoginValues = z.infer<typeof loginSchema>;