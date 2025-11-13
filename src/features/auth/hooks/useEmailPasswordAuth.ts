import { useCallback, useState } from "react";

import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

import type { SignInValues, SignUpValues, ResetPasswordValues, ChangeEmailValues } from "../schemas";

export interface AuthResult {
  success: boolean;
  error?: string;
}

type AuthMode = "signIn" | "signUp" | "resetPassword" | "updatePassword" | "changeEmail" | null;

declare const window: any;

export function useEmailPasswordAuth() {
  const [loading, setLoading] = useState<AuthMode>(null);

  const resetPassword = async (email: string): Promise<AuthResult> => {
    setLoading("resetPassword");
    try {
      const { error } = await supabase.auth.resetPasswordForEmail(email, {
        redirectTo: `${window.location.origin}/auth?reset=true`,
      });

      if (error) {
        console.error("Password reset error:", error);
        const message = error.message || "Failed to send password reset email";
        toast.error(message);
        return { success: false, error: message };
      }

      toast.success("Password reset email sent! Check your inbox.");
      return { success: true };
    } catch (error) {
      console.error("Unexpected error during password reset:", error);
      const message = "An unexpected error occurred";
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(null);
    }
  };

  const handleSignIn = useCallback(async (values: SignInValues): Promise<AuthResult> => {
    setLoading("signIn");
    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: values.email,
        password: values.password,
      });

      if (error) {
        console.error("Sign in error:", error.message);
        const message = error.message.includes("Invalid login credentials")
          ? "Invalid email or password"
          : error.message.includes("Email not confirmed")
          ? "Please confirm your email address before signing in"
          : error.message;
        toast.error(message);
        return { success: false, error: message };
      }

      if (!data.session) {
        const message = "Failed to create session. Please try again.";
        toast.error(message);
        return { success: false, error: message };
      }

      toast.success("Signed in successfully!");
      return { success: true };
    } catch (error) {
      console.error("Unexpected sign in error:", error);
      const message = "An unexpected error occurred during sign in";
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(null);
    }
  }, []);

  const handleSignUp = useCallback(async (values: SignUpValues): Promise<AuthResult> => {
    setLoading("signUp");
    try {
      const { confirmPassword: _confirm, ...rest } = values;
      const { error } = await supabase.auth.signUp({
        email: rest.email,
        password: rest.password,
        options: {
          emailRedirectTo: `${window.location.origin}/`,
          data: {
            first_name: rest.firstName,
            last_name: rest.lastName,
            company_name: rest.companyName,
            job_title: rest.jobTitle,
            user_type: rest.userType,
          },
        },
      });

      if (error) {
        const message = error.message.includes("already registered")
          ? "This email is already registered. Please sign in instead."
          : error.message;
        toast.error(message);
        return { success: false, error: message };
      }

      toast.success("Account created! Please check your email to confirm your address before signing in.");
      return { success: true };
    } catch (error) {
      console.error(error);
      const message = "An unexpected error occurred";
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(null);
    }
  }, []);

  const updatePassword = useCallback(async (values: ResetPasswordValues): Promise<AuthResult> => {
    setLoading("updatePassword");
    try {
      const { error } = await supabase.auth.updateUser({
        password: values.password,
      });

      if (error) {
        const message = error.message || "Failed to update password";
        toast.error(message);
        return { success: false, error: message };
      }

      toast.success("Password updated successfully!");
      return { success: true };
    } catch (error) {
      console.error("Unexpected error during password update:", error);
      const message = "An unexpected error occurred";
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(null);
    }
  }, []);

  const changeEmail = useCallback(async (values: ChangeEmailValues): Promise<AuthResult> => {
    setLoading("changeEmail");
    try {
      // First get current user email
      const { data: { user } } = await supabase.auth.getUser();
      if (!user?.email) {
        const message = "Unable to verify current user";
        toast.error(message);
        return { success: false, error: message };
      }

      // Verify password by attempting sign in
      const { error: verifyError } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: values.password,
      });

      if (verifyError) {
        const message = "Incorrect password";
        toast.error(message);
        return { success: false, error: message };
      }

      // Update email via Supabase Auth
      const { error } = await supabase.auth.updateUser({
        email: values.newEmail,
      });

      if (error) {
        const message = error.message || "Failed to update email";
        toast.error(message);
        return { success: false, error: message };
      }

      toast.success("Email change initiated! Check both email addresses for confirmation links.");
      return { success: true };
    } catch (error) {
      console.error("Unexpected error during email change:", error);
      const message = "An unexpected error occurred";
      toast.error(message);
      return { success: false, error: message };
    } finally {
      setLoading(null);
    }
  }, []);

  return {
    loading,
    signIn: handleSignIn,
    signUp: handleSignUp,
    resetPassword,
    updatePassword,
    changeEmail,
  };
}
