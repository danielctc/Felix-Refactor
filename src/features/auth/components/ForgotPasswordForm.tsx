import { zodResolver } from "@hookform/resolvers/zod";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { z } from "zod";

import { Button } from "@/components/ui/button";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { CheckCircle2 } from "lucide-react";

const forgotPasswordSchema = z.object({
  email: z.string().email("Please enter a valid email address"),
});

type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>;

interface ForgotPasswordFormProps {
  onSubmit: (email: string) => Promise<{ success: boolean; error?: string }>;
  loading?: boolean;
  onBackToSignIn: () => void;
}

export function ForgotPasswordForm({ onSubmit, loading, onBackToSignIn }: ForgotPasswordFormProps) {
  const [formError, setFormError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  
  const form = useForm<ForgotPasswordValues>({
    resolver: zodResolver(forgotPasswordSchema),
    defaultValues: {
      email: "",
    },
  });

  const handleSubmit = form.handleSubmit(async (values) => {
    setFormError(null);
    setSuccess(false);
    
    const result = await onSubmit(values.email);

    if (result.success) {
      setSuccess(true);
      form.reset();
      return;
    }

    if (result.error) {
      setFormError(result.error);
    }
  });

  const isPending = Boolean(loading);

  if (success) {
    return (
      <div className="space-y-4">
        <Alert className="border-green-500/50 bg-green-500/10">
          <CheckCircle2 className="h-4 w-4 text-green-500" />
          <AlertDescription className="text-sm">
            Password reset link sent! Check your inbox. Clicking the link will automatically log you in so you can set a new password.
          </AlertDescription>
        </Alert>
        <Button
          type="button"
          variant="outline"
          className="w-full"
          onClick={onBackToSignIn}
        >
          Back to Sign In
        </Button>
      </div>
    );
  }

  return (
    <Form {...form}>
      <form onSubmit={handleSubmit} className="space-y-4" aria-busy={isPending}>
        <p className="text-sm text-muted-foreground">
          We'll send you a secure link to your email. Clicking it will log you in automatically and allow you to set a new password.
        </p>
        
        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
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
        
        {formError && <p className="text-sm font-medium text-destructive">{formError}</p>}
        
        <div className="space-y-2">
          <Button type="submit" variant="hero" className="w-full" disabled={isPending}>
            {isPending ? "Sending..." : "Send Reset Link"}
          </Button>
          <Button
            type="button"
            variant="ghost"
            className="w-full"
            onClick={onBackToSignIn}
            disabled={isPending}
          >
            Back to Sign In
          </Button>
        </div>
      </form>
    </Form>
  );
}
