import { z } from "zod";
import type { infer as ZodInfer } from "zod";

export const signInSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});

export const signUpSchema = signInSchema
  .extend({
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

export type SignInValues = ZodInfer<typeof signInSchema>;
export type SignUpValues = ZodInfer<typeof signUpSchema>;
