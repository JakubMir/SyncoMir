import * as z from "zod";

export const requestResetSchema = z.object({
    email: z.email("Invalid email")
})

export type RequestResetValues = z.infer<typeof requestResetSchema>;