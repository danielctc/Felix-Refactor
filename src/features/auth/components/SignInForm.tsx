import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import { signInSchema, type SignInValues } from "../schemas";
import type { AuthResult } from "../hooks/useEmailPasswordAuth";

interface SignInFormProps {
  onSubmit: (values: SignInValues) => Promise<AuthResult>;
  loading?: boolean;
}

export function SignInForm({ onSubmit, loading }: SignInFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await onSubmit(values);

    if (result.success) {
      form.reset();
      return;
    }

    if (result.error) {
      setFormError(result.error);
    }
  });

  const isPending = Boolean(loading);

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="space-y-4" aria-busy={isPending}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="current-password"
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        {formError && <p className="text-sm font-medium text-destructive">{formError}</p>}
        <Button type="submit" variant="hero" className="w-full" disabled={isPending}>
          {isPending ? "Signing in..." : "Sign In"}
        </Button>
      </form>
    </Form>
  );
}

interface SignInFormWithForgotProps extends SignInFormProps {
  onForgotPassword?: () => void;
}

export function SignInFormWithForgot({ onSubmit, loading, onForgotPassword }: SignInFormWithForgotProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<SignInValues>({
    resolver: zodResolver(signInSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    const result = await onSubmit(values);

    if (result.success) {
      form.reset();
      return;
    }

    if (result.error) {
      setFormError(result.error);
    }
  });

  const isPending = Boolean(loading);

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="space-y-4" aria-busy={isPending}>
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="you@example.com"
                  autoComplete="email"
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />
        <FormField
          control={form.control}
          name="password"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="current-password"
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              {onForgotPassword && (
                <div className="flex justify-end mt-1">
                  <button
                    type="button"
                    onClick={onForgotPassword}
                    className="text-xs hover:underline transition-opacity hover:opacity-80"
                    style={{ color: 'hsl(45 100% 50%)' }}
                    disabled={isPending}
                  >
                    Forgot password?
                  </button>
                </div>
              )}
              <FormMessage />
            </FormItem>
          )}
        />
        {formError && <p className="text-sm font-medium text-destructive">{formError}</p>}
        <div className="pt-2">
          <Button type="submit" variant="hero" className="w-full" disabled={isPending}>
            {isPending ? "Signing in..." : "Sign In"}
          </Button>
        </div>
      </form>
    </Form>
  );
}
