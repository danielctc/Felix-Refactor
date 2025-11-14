import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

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
                  placeholder="you@company.com (corporate email only)"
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
              <Select onValueChange={field.onChange} defaultValue={field.value} disabled={isPending}>
                <FormControl>
                  <SelectTrigger>
                    <SelectValue placeholder="Select your role" />
                  </SelectTrigger>
                </FormControl>
                <SelectContent>
                  <SelectItem value="end_user">End User</SelectItem>
                  <SelectItem value="channel_partner">Channel Partner / VAR</SelectItem>
                  <SelectItem value="vendor">Vendor</SelectItem>
                  <SelectItem value="distributor">Distributor</SelectItem>
                </SelectContent>
              </Select>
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
