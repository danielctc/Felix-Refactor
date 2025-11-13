import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Info } from "lucide-react";
import { changeEmailSchema, type ChangeEmailValues } from "../schemas";
import type { AuthResult } from "../hooks/useEmailPasswordAuth";

interface ChangeEmailFormProps {
  currentEmail: string;
  onSubmit: (values: ChangeEmailValues) => Promise<AuthResult>;
  loading: boolean;
}

export function ChangeEmailForm({ currentEmail, onSubmit, loading }: ChangeEmailFormProps) {
  const form = useForm<ChangeEmailValues>({
    resolver: zodResolver(changeEmailSchema),
    defaultValues: {
      newEmail: "",
      password: "",
    },
  });

  const handleSubmit = async (values: ChangeEmailValues) => {
    const result = await onSubmit(values);
    if (result.success) {
      form.reset();
    }
  };

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-4">
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription className="text-sm">
            <strong>Changing your email is useful when you change jobs or need to update your company email address.</strong>
            <br />
            You'll receive confirmation emails at both your old and new addresses. Click the link in your new email to complete the change. Your old email will remain active until you confirm the new one.
          </AlertDescription>
        </Alert>

        <div className="space-y-2">
          <Label>Current Email</Label>
          <Input type="email" value={currentEmail} disabled className="bg-muted" />
        </div>

        <FormField
          control={form.control}
          name="newEmail"
          render={({ field }) => (
            <FormItem>
              <FormLabel>New Email Address</FormLabel>
              <FormControl>
                <Input type="email" placeholder="your.new@company.com" {...field} />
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
              <FormLabel>Password (for verification)</FormLabel>
              <FormControl>
                <Input type="password" placeholder="Enter your password" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Updating..." : "Change Email Address"}
        </Button>
      </form>
    </Form>
  );
}
