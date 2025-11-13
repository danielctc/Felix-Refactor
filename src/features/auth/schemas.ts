import { z } from "zod";
import type { infer as ZodInfer } from "zod";

// Personal email domains that are not allowed
const BLOCKED_EMAIL_DOMAINS = [
  'gmail.com', 'googlemail.com',
  'outlook.com', 'hotmail.com', 'live.com',
  'yahoo.com', 'ymail.com',
  'aol.com',
  'icloud.com', 'me.com',
  'protonmail.com', 'proton.me',
  'mail.com',
  'zoho.com',
];

const isCompanyEmail = (email: string): boolean => {
  const domain = email.toLowerCase().split('@')[1];
  return !BLOCKED_EMAIL_DOMAINS.includes(domain);
};

export const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signUpSchema = signInSchema
  .extend({
    email: z.string()
      .email("Invalid email address")
      .refine(isCompanyEmail, {
        message: "Please use your company email address. Personal email providers (Gmail, Outlook, Yahoo, etc.) are not permitted.",
      }),
    firstName: z.string().min(1, "First name is required"),
    lastName: z.string().min(1, "Last name is required"),
    companyName: z.string().min(1, "Company name is required"),
    jobTitle: z.string().min(1, "Job title is required"),
    userType: z.enum(["end_user", "channel_partner", "vendor", "distributor"], {
      errorMap: () => ({ message: "Select a user type" }),
    }),
    confirmPassword: z.string().min(6, "Confirm your password"),
  })
  .superRefine((values, ctx) => {
    if (values.password !== values.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match",
      });
    }
  });

export const resetPasswordSchema = z
  .object({
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string().min(6, "Confirm your password"),
  })
  .superRefine((values, ctx) => {
    if (values.password !== values.confirmPassword) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["confirmPassword"],
        message: "Passwords do not match",
      });
    }
  });

export const changeEmailSchema = z.object({
  newEmail: z.string()
    .email("Invalid email address")
    .refine(isCompanyEmail, {
      message: "Please use your company email address. Personal email providers (Gmail, Outlook, Yahoo, etc.) are not permitted.",
    }),
  password: z.string().min(1, "Password is required for verification"),
});

export type SignInValues = ZodInfer<typeof signInSchema>;
export type SignUpValues = ZodInfer<typeof signUpSchema>;
export type ResetPasswordValues = ZodInfer<typeof resetPasswordSchema>;
export type ChangeEmailValues = ZodInfer<typeof changeEmailSchema>;
