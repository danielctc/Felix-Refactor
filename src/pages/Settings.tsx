import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import type { Tables } from "@/integrations/supabase/types";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";

interface SettingsFormValues {
  fullName: string;
  company: string;
  jobTitle: string;
  interestTags: string;
}

type UserProfileRow = Tables<"user_profiles"> | null;

type ProfileQueryResult = {
  user: Awaited<ReturnType<typeof supabase.auth.getUser>>["data"]["user"];
  profile: UserProfileRow;
};

const parseInterestTags = (value: string) =>
  value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag, index, array) => tag.length > 0 && array.indexOf(tag) === index);

const normalizeSupabaseError = (
  supabaseError: { message?: string } | null,
  fallbackMessage: string,
) => {
  const message =
    typeof supabaseError?.message === "string" && supabaseError.message.trim().length > 0
      ? supabaseError.message
      : fallbackMessage;

  return Object.assign(new Error(message), {
    cause: supabaseError ?? undefined,
  });
};

const Settings = () => {
  const queryClient = useQueryClient();
  const form = useForm<SettingsFormValues>({
    defaultValues: {
      fullName: "",
      company: "",
      jobTitle: "",
      interestTags: "",
    },
  });

  const { data, isLoading, isError, error } = useQuery<ProfileQueryResult>({
    queryKey: ["settings", "profile"],
    queryFn: async () => {
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();

      if (userError) {
        throw normalizeSupabaseError(userError, "Failed to load user");
      }

      if (!user) {
        throw new Error("No authenticated user");
      }

      const { data: profile, error: profileError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (profileError && profileError.code !== "PGRST116") {
        throw normalizeSupabaseError(profileError, "Failed to load profile");
      }

      return { user, profile: profile ?? null };
    },
    staleTime: 1000 * 60,
  });

  useEffect(() => {
    if (!data?.user) return;

    const metadata = data.user.user_metadata ?? {};
    const fallbackName = [metadata.first_name, metadata.last_name]
      .filter((value) => typeof value === "string" && value.length > 0)
      .join(" ");

    form.reset({
      fullName:
        (typeof metadata.full_name === "string" && metadata.full_name.length > 0
          ? metadata.full_name
          : fallbackName) || "",
      company:
        (typeof metadata.company_name === "string" && metadata.company_name.length > 0
          ? metadata.company_name
          : typeof metadata.company === "string"
            ? metadata.company
            : "") || "",
      jobTitle:
        (typeof metadata.job_title === "string" && metadata.job_title.length > 0
          ? metadata.job_title
          : "") || "",
      interestTags: data.profile?.interest_tags?.join(", ") ?? "",
    });
  }, [data, form]);

  const updateSettings = useMutation({
    mutationFn: async (values: SettingsFormValues) => {
      if (!data?.user) {
        throw new Error("No authenticated session found");
      }

      const { error: updateError } = await supabase.auth.updateUser({
        data: {
          full_name: values.fullName.trim() || null,
          company_name: values.company.trim() || null,
          job_title: values.jobTitle.trim() || null,
        },
      });

      if (updateError) {
        throw normalizeSupabaseError(updateError, "Failed to update profile");
      }

      const interestTags = parseInterestTags(values.interestTags);

      const { error: profileError } = await supabase
        .from("user_profiles")
        .upsert({
          user_id: data.user.id,
          interest_tags: interestTags,
          updated_at: new Date().toISOString(),
        });

      if (profileError) {
        throw normalizeSupabaseError(profileError, "Failed to update profile preferences");
      }
    },
    onSuccess: (_, variables) => {
      toast.success("Settings saved");
      form.reset(variables);
      queryClient.invalidateQueries({ queryKey: ["settings", "profile"] });
    },
    onError: (mutationError: unknown) => {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to update settings";
      toast.error(message);
    },
  });

  const onSubmit = form.handleSubmit(async (values) => {
    await updateSettings.mutateAsync(values);
  });

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Settings</h1>
          <p className="text-muted-foreground">
            Update your profile details and tailor partner recommendations.
          </p>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="space-y-4 py-6">
              <Skeleton className="h-6 w-48" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </CardContent>
          </Card>
        ) : isError ? (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>Unable to load settings</AlertTitle>
            <AlertDescription>{error instanceof Error ? error.message : String(error)}</AlertDescription>
          </Alert>
        ) : (
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="space-y-6">
                <div className="grid gap-6 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="fullName">Full name</Label>
                    <Input
                      id="fullName"
                      {...form.register("fullName", { required: "Please enter your name" })}
                    />
                    {form.formState.errors.fullName && (
                      <p className="text-sm text-destructive">
                        {form.formState.errors.fullName.message}
                      </p>
                    )}
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="company">Company</Label>
                    <Input id="company" {...form.register("company")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="jobTitle">Job title</Label>
                    <Input id="jobTitle" {...form.register("jobTitle")} />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="interestTags">Interest tags</Label>
                    <Input
                      id="interestTags"
                      placeholder="security, ai, automation"
                      {...form.register("interestTags")}
                    />
                    <p className="text-sm text-muted-foreground">
                      Comma-separated list used to personalise partner suggestions.
                    </p>
                  </div>
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => form.reset()}
                    disabled={updateSettings.isLoading}
                  >
                    Reset
                  </Button>
                  <Button type="submit" disabled={updateSettings.isLoading}>
                    {updateSettings.isLoading ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Settings;
