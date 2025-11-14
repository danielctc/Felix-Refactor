import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";

import { signUpSchema, type SignUpValues } from "../schemas";
import type { AuthResult } from "../hooks/useEmailPasswordAuth";

interface SignUpFormProps {
  onSubmit: (values: SignUpValues) => Promise<AuthResult>;
  loading?: boolean;
}

export function SignUpForm({ onSubmit, loading }: SignUpFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const form = useForm<SignUpValues>({
    resolver: zodResolver(signUpSchema),
    defaultValues: {
      email: "",
      password: "",
      confirmPassword: "",
      firstName: "",
      lastName: "",
      companyName: "",
      jobTitle: "",
      userType: "end_user",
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
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <FormField
            control={form.control}
            name="firstName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[hsl(45_100%_50%)]">First Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="John"
                    autoComplete="given-name"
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
            name="lastName"
            render={({ field }) => (
              <FormItem>
                <FormLabel className="text-[hsl(45_100%_50%)]">Last Name</FormLabel>
                <FormControl>
                  <Input
                    placeholder="Smith"
                    autoComplete="family-name"
                    disabled={isPending}
                    {...field}
                  />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
        </div>

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem className="mb-6">
              <FormLabel className="text-[hsl(45_100%_50%)]">Company Email</FormLabel>
              <FormControl>
                <Input
                  type="email"
                  placeholder="you@company.com"
                  autoComplete="email"
                  disabled={isPending}
                  {...field}
                />
              </FormControl>
              <p className="text-xs text-muted-foreground/80 mt-1.5 ml-0.5">
                Please use your corporate email address. Personal email providers are not accepted.
              </p>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="companyName"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">Company Name</FormLabel>
              <FormControl>
                <Input
                  placeholder="Acme Corp"
                  autoComplete="organization"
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
          name="jobTitle"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">Job Title</FormLabel>
              <FormControl>
                <Input
                  placeholder="IT Manager"
                  autoComplete="organization-title"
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
          name="userType"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">I am an</FormLabel>
              <FormControl>
                <select
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                  disabled={isPending}
                  {...field}
                >
                  <option value="end_user">End User</option>
                  <option value="channel_partner">Channel Partner / VAR</option>
                  <option value="vendor">Vendor</option>
                  <option value="distributor">Distributor</option>
                </select>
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
                  autoComplete="new-password"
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
          name="confirmPassword"
          render={({ field }) => (
            <FormItem>
              <FormLabel className="text-[hsl(45_100%_50%)]">Confirm Password</FormLabel>
              <FormControl>
                <Input
                  type="password"
                  autoComplete="new-password"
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
          {isPending ? "Creating account..." : "Sign Up"}
        </Button>
      </form>
    </Form>
  );
}
