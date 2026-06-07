import { z } from "zod";

const username = z
  .string()
  .trim()
  .min(3)
  .max(40)
  .regex(/^[a-zA-Z0-9._-]+$/)
  .transform((value) => value.toLowerCase());

const password = z.string().min(8).max(128);

export const loginSchema = z.object({ username, password });
export const registrationSchema = z.object({
  name: z.string().trim().min(2).max(100),
  username,
  password,
});
export const forgotPasswordSchema = z.object({ username });
export const changePasswordSchema = z
  .object({
    currentPassword: password,
    newPassword: password,
  })
  .refine(({ currentPassword, newPassword }) => currentPassword !== newPassword, {
    message: "A nova senha deve ser diferente da atual.",
    path: ["newPassword"],
  });
