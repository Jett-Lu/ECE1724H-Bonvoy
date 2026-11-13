import { z } from "zod";

import { AppError } from "../../../common/errors/app-error.js";

export const loginSchema = z.strictObject({
    email: z.string()
        .trim()
        .max(320, {
            error: "Email must not exceed 320 characters.",
        }).pipe(z.email({
            error: "Invalid email address.",
        })),
    password: z.string()
        .min(1, {
            error: "Password is required.",
        })
        .max(128, {
            error: "Password must not exceed 128 characters.",
        }),
    rememberMe: z.boolean().default(false),
})

export type LoginInput = z.infer<typeof loginSchema>;

export function parseLoginInput(input: unknown): LoginInput {
    const result = loginSchema.safeParse(input);

    if (!result.success) {
        throw new AppError({
            statusCode: 400,
            code: "VALIDATION_ERROR",
            message: "Request body is invalid.",
            errors: result.error.issues.map((issue) => ({
                field: issue.path.join(".") || "body",
                code: issue.code,
                message: issue.message,
            })),
        });
    }

    return result.data;
}