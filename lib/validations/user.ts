import { z } from "zod";

export const registerSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters")
    .regex(/[A-Z]/, "Password must contain at least one uppercase letter")
    .regex(/[0-9]/, "Password must contain at least one number"),
  display_name: z
    .string()
    .min(2, "Display name must be at least 2 characters")
    .max(50, "Display name must be 50 characters or less")
    .regex(
      /^[a-zA-Z0-9 _-]+$/,
      "Display name can only contain letters, numbers, spaces, hyphens, and underscores"
    ),
  role: z.enum(["buyer", "seller"] as const, {
    errorMap: () => ({ message: "Role must be buyer or seller" }),
  }),
});

export const loginSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(1, "Password is required"),
});

export const updateProfileSchema = z.object({
  display_name: z
    .string()
    .min(2)
    .max(50)
    .regex(/^[a-zA-Z0-9 _-]+$/)
    .optional(),
  bio: z.string().max(500, "Bio must be 500 characters or less").optional(),
  website_url: z
    .string()
    .url("Must be a valid URL")
    .max(200)
    .optional()
    .or(z.literal("")),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
