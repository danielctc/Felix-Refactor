import { useEffect, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { getSupabaseClient } from "@/lib/supabase-safe";
import type { Tables } from "@/integrations/supabase/types";
import type { User } from "@supabase/supabase-js";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { AlertCircle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formatDistanceToNow } from "date-fns";
import { MailCheck, SendHorizontal, TimerReset, Mail } from "lucide-react";
import { ChangeEmailForm } from "@/features/auth/components/ChangeEmailForm";
import { useEmailPasswordAuth } from "@/features/auth/hooks/useEmailPasswordAuth";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";

type EmailScheduleDay =
  | "monday"
  | "tuesday"
  | "wednesday"
  | "thursday"
  | "friday"
  | "saturday"
  | "sunday";

interface EmailPreferencesFormValues {
  sendOnFirstBuild: boolean;
  sendOnRefresh: boolean;
  sendOnWeekly: boolean;
  sendOnMajorChange: boolean;
  weeklyDay: EmailScheduleDay;
  sendTime: string;
  timezone: string;
  subjectTemplate: string;
}

interface SettingsFormValues {
  fullName: string;
  company: string;
  jobTitle: string;
  interestTags: string;
  emailPreferences: EmailPreferencesFormValues;
}

type UserProfileRow = Tables<"user_profiles"> | null;

type ProfileQueryResult = {
  user: User | null;
  profile: UserProfileRow;
};

const resolveDisplayName = (metadata: Record<string, unknown> | null | undefined) => {
  if (!metadata) return "";

  if (typeof metadata.full_name === "string" && metadata.full_name.trim().length > 0) {
    return metadata.full_name.trim();
  }

  const parts = [metadata.first_name, metadata.last_name]
    .map((value) => (typeof value === "string" ? value.trim() : ""))
    .filter((value) => value.length > 0);

  return parts.join(" ");
};

const parseInterestTags = (value: string) =>
  value
    .split(",")
    .map((tag) => tag.trim())
    .filter((tag, index, array) => tag.length > 0 && array.indexOf(tag) === index);

const getBrowserTimezone = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone ?? "UTC";
  } catch (_) {
    return "UTC";
  }
};

const createDefaultEmailPreferences = (): EmailPreferencesFormValues => ({
  sendOnFirstBuild: true,
  sendOnRefresh: true,
  sendOnWeekly: false,
  sendOnMajorChange: true,
  weeklyDay: "monday",
  sendTime: "09:00",
  timezone: getBrowserTimezone(),
  subjectTemplate: "[Report] {{title}} — {{date}}",
});

const EMAIL_DAYS: EmailScheduleDay[] = [
  "monday",
  "tuesday",
  "wednesday",
  "thursday",
  "friday",
  "saturday",
  "sunday",
];

const mergeEmailPreferences = (
  candidate: unknown,
  fallback: EmailPreferencesFormValues,
): EmailPreferencesFormValues => {
  if (!candidate || typeof candidate !== "object") {
    return fallback;
  }

  const value = candidate as Record<string, unknown>;

  const ensureBoolean = (key: keyof EmailPreferencesFormValues, defaultValue: boolean) => {
    const raw = value[key as string];
    return typeof raw === "boolean" ? raw : defaultValue;
  };

  const ensureDay = (): EmailScheduleDay => {
    const raw = value.weeklyDay;
    return EMAIL_DAYS.includes(raw as EmailScheduleDay)
      ? (raw as EmailScheduleDay)
      : fallback.weeklyDay;
  };

  const ensureTime = () => {
    const raw = value.sendTime;
    return typeof raw === "string" && /^\d{2}:\d{2}$/.test(raw) ? raw : fallback.sendTime;
  };

  const ensureString = (key: keyof EmailPreferencesFormValues, defaultValue: string) => {
    const raw = value[key as string];
    return typeof raw === "string" && raw.trim().length > 0 ? raw.trim() : defaultValue;
  };

  return {
    sendOnFirstBuild: ensureBoolean("sendOnFirstBuild", fallback.sendOnFirstBuild),
    sendOnRefresh: ensureBoolean("sendOnRefresh", fallback.sendOnRefresh),
    sendOnWeekly: ensureBoolean("sendOnWeekly", fallback.sendOnWeekly),
    sendOnMajorChange: ensureBoolean("sendOnMajorChange", fallback.sendOnMajorChange),
    weeklyDay: ensureDay(),
    sendTime: ensureTime(),
    timezone: ensureString("timezone", fallback.timezone),
    subjectTemplate: ensureString("subjectTemplate", fallback.subjectTemplate),
  };
};

const sanitizeEmailPreferences = (
  values: EmailPreferencesFormValues,
  fallback: EmailPreferencesFormValues,
): EmailPreferencesFormValues => ({
  sendOnFirstBuild: Boolean(values.sendOnFirstBuild),
  sendOnRefresh: Boolean(values.sendOnRefresh),
  sendOnWeekly: Boolean(values.sendOnWeekly),
  sendOnMajorChange: Boolean(values.sendOnMajorChange),
  weeklyDay: EMAIL_DAYS.includes(values.weeklyDay) ? values.weeklyDay : fallback.weeklyDay,
  sendTime: /^\d{2}:\d{2}$/.test(values.sendTime) ? values.sendTime : fallback.sendTime,
  timezone: values.timezone.trim().length > 0 ? values.timezone.trim() : fallback.timezone,
  subjectTemplate:
    values.subjectTemplate.trim().length > 0
      ? values.subjectTemplate.trim()
      : fallback.subjectTemplate,
});

const capitalise = (value: string) => value.charAt(0).toUpperCase() + value.slice(1);

interface EmailSummaryResponse {
  slug: string;
  emailId: string | null;
  subject: string | null;
  skipped?: boolean;
  reason?: string | null;
  trigger?: string | null;
  preferences?: EmailPreferencesFormValues;
}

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
  const { loading, changeEmail } = useEmailPasswordAuth();
  const defaultEmailPreferences = useMemo(() => createDefaultEmailPreferences(), []);
  const [testSlug, setTestSlug] = useState("");
  const [testResult, setTestResult] = useState<
    | { status: "success"; emailId: string | null; subject: string | null; sentAt: string }
    | { status: "skipped"; subject: string | null; reason: string; sentAt: string }
    | null
  >(null);
  const form = useForm<SettingsFormValues>({
    defaultValues: {
      fullName: "",
      company: "",
      jobTitle: "",
      interestTags: "",
      emailPreferences: defaultEmailPreferences,
    },
  });

  const { data, isPending, isError, error } = useQuery<ProfileQueryResult>({
    queryKey: ["settings", "profile"],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error("Backend not available");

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

      if (profileError) {
        throw normalizeSupabaseError(profileError, "Failed to load user profile");
      }

      return { user, profile };
    },
    staleTime: 1000 * 60,
  });

  // Fetch user tokens
  const { data: userTokens } = useQuery({
    queryKey: ["user-tokens", data?.user?.id],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase || !data?.user?.id) return null;
      
      const { data: tokens } = await supabase
        .from("user_tokens")
        .select("*")
        .eq("user_id", data.user.id)
        .maybeSingle();
      return tokens;
    },
    enabled: !!data?.user?.id,
  });

  // Check admin status separately
  const { data: userRoles } = useQuery({
    queryKey: ["user-roles", data?.user?.id],
    queryFn: async () => {
      const supabase = getSupabaseClient();
      if (!supabase || !data?.user?.id) return [];
      
      const { data: roles } = await supabase
        .from("user_roles")
        .select("role")
        .eq("user_id", data.user.id);
      return roles || [];
    },
    enabled: !!data?.user?.id,
  });

  const isAdmin = userRoles?.some(r => r.role === "admin" || r.role === "superadmin") ?? false;

  useEffect(() => {
    if (!data?.user) return;

    const metadata = data.user.user_metadata ?? {};
    const displayName = resolveDisplayName(metadata);

    form.reset({
      fullName:
        (typeof metadata.full_name === "string" && metadata.full_name.length > 0
          ? metadata.full_name
          : displayName) || "",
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
      emailPreferences: mergeEmailPreferences(
        data.profile?.email_preferences ?? null,
        defaultEmailPreferences,
      ),
    });
  }, [data, form, defaultEmailPreferences]);

  const updateSettings = useMutation({
    mutationFn: async (values: SettingsFormValues) => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error("Backend not available");
      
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

      const emailPreferences = sanitizeEmailPreferences(
        values.emailPreferences,
        defaultEmailPreferences,
      );

      const { error: profileError } = await supabase
        .from("user_profiles")
        .upsert({
          user_id: data.user.id,
          interest_tags: interestTags,
          updated_at: new Date().toISOString(),
          email_preferences: emailPreferences,
        } as any);

      if (profileError) {
        throw normalizeSupabaseError(profileError, "Failed to update profile preferences");
      }
    },
    onSuccess: (_, variables) => {
      toast.success("Settings saved");
      form.reset({
        ...variables,
        emailPreferences: sanitizeEmailPreferences(
          variables.emailPreferences,
          defaultEmailPreferences,
        ),
      });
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

  const userMetadata = (data?.user?.user_metadata ?? null) as Record<string, unknown> | null;
  const displayName = resolveDisplayName(userMetadata);
  const identifier = displayName || data?.user?.email || data?.user?.id || "";
  const nextRefreshDate = data?.profile?.search_credits_refresh_at
    ? new Date(data.profile.search_credits_refresh_at)
    : null;
  const formattedRefreshDate =
    nextRefreshDate && !Number.isNaN(nextRefreshDate.getTime())
      ? nextRefreshDate.toLocaleDateString(undefined, {
          year: "numeric",
          month: "short",
          day: "numeric",
        })
      : null;

  const emailPreferences = form.watch("emailPreferences");

  const triggerBadges = useMemo(() => {
    const prefs = emailPreferences ?? defaultEmailPreferences;
    const badges: { label: string; variant?: "default" | "secondary" }[] = [];

    if (prefs.sendOnFirstBuild) badges.push({ label: "First build" });
    if (prefs.sendOnRefresh) badges.push({ label: "On refresh" });
    if (prefs.sendOnWeekly) badges.push({ label: "Weekly digest" });
    if (prefs.sendOnMajorChange) badges.push({ label: "Major change" });

    if (badges.length === 0) {
      return [{ label: "Email summaries disabled", variant: "secondary" as const }];
    }

    return badges;
  }, [emailPreferences, defaultEmailPreferences]);

  const weeklyScheduleSummary = useMemo(() => {
    const prefs = emailPreferences ?? defaultEmailPreferences;
    if (!prefs.sendOnWeekly) {
      return "Weekly digest is currently disabled.";
    }

    const timezone = prefs.timezone || "UTC";
    return `Sends every ${capitalise(prefs.weeklyDay)} at ${prefs.sendTime} (${timezone}).`;
  }, [emailPreferences, defaultEmailPreferences]);

  const testEmail = useMutation({
    mutationFn: async (slug: string) => {
      const supabase = getSupabaseClient();
      if (!supabase) throw new Error("Backend not available");
      
      if (!data?.user?.email || !data.user.id) {
        throw new Error("Unable to resolve your email address");
      }

      const trimmedSlug = slug.trim();
      if (!trimmedSlug) {
        throw new Error("Provide a report slug to send a test email");
      }

      const payload = {
        slug: trimmedSlug,
        to: data.user.email,
        preference_user_id: data.user.id,
        trigger: "test",
        respect_preferences: false,
      };

      const { data: response, error: invokeError } = await supabase.functions.invoke<EmailSummaryResponse>(
        "email-summary",
        {
          body: payload,
        },
      );

      if (invokeError) {
        throw invokeError;
      }

      return response ?? null;
    },
    onSuccess: (response) => {
      const sentAt = new Date().toISOString();
      if (response?.skipped) {
        toast.info(response.reason ?? "Email skipped due to preferences");
        setTestResult({
          status: "skipped",
          reason: response.reason ?? "Skipped by preferences",
          subject: response.subject ?? null,
          sentAt,
        });
        return;
      }

      toast.success("Test email sent via Resend");
      setTestResult({
        status: "success",
        emailId: response?.emailId ?? null,
        subject: response?.subject ?? null,
        sentAt,
      });
    },
    onError: (mutationError: unknown) => {
      const message =
        mutationError instanceof Error
          ? mutationError.message
          : "Failed to send test email";
      toast.error(message);
    },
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

        {isPending ? (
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
              <div className="mb-6 grid gap-4 rounded-md border bg-muted/40 p-4 md:grid-cols-2">
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Signed in as</p>
                  <p className="text-lg font-semibold">
                    {identifier || "Unknown user"}
                  </p>
                  {data.user && (
                    <p className="break-all text-xs text-muted-foreground">
                      User ID: {data.user.id}
                    </p>
                  )}
                </div>
                <div className="space-y-1">
                  <p className="text-sm font-medium text-muted-foreground">Report Credits</p>
                  <p className="text-2xl font-semibold">
                    {typeof userTokens?.tokens_remaining === "number"
                      ? userTokens.tokens_remaining
                      : "0"}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {typeof userTokens?.tokens_total === "number"
                      ? `Out of ${userTokens.tokens_total} total credits`
                      : "Credits available for generating reports"}
                  </p>
                </div>
              </div>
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
                <div className="space-y-4 rounded-lg border bg-muted/20 p-4">
                  <div className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
                    <div className="space-y-1">
                      <h3 className="text-lg font-semibold">Email summary schedule</h3>
                      <p className="text-sm text-muted-foreground">
                        Decide when Felix sends report summaries on your behalf.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {triggerBadges.map((badge) => (
                        <Badge
                          key={badge.label}
                          variant={badge.variant ?? "default"}
                          className="uppercase"
                        >
                          {badge.label}
                        </Badge>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <TimerReset className="h-4 w-4" />
                    <span>{weeklyScheduleSummary}</span>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <div className="flex items-center justify-between gap-4 rounded-md border bg-background p-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">After first build</p>
                        <p className="text-sm text-muted-foreground">
                          Send a one-off summary when a dashboard is created.
                        </p>
                      </div>
                      <Controller
                        control={form.control}
                        name="emailPreferences.sendOnFirstBuild"
                        render={({ field }) => (
                          <Switch
                            checked={Boolean(field.value)}
                            onCheckedChange={field.onChange}
                            disabled={updateSettings.isPending}
                          />
                        )}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-md border bg-background p-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">On refresh</p>
                        <p className="text-sm text-muted-foreground">
                          Deliver an update whenever the report is rebuilt manually.
                        </p>
                      </div>
                      <Controller
                        control={form.control}
                        name="emailPreferences.sendOnRefresh"
                        render={({ field }) => (
                          <Switch
                            checked={Boolean(field.value)}
                            onCheckedChange={field.onChange}
                            disabled={updateSettings.isPending}
                          />
                        )}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-md border bg-background p-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Weekly digest</p>
                        <p className="text-sm text-muted-foreground">
                          Schedule a recurring summary at your preferred slot.
                        </p>
                      </div>
                      <Controller
                        control={form.control}
                        name="emailPreferences.sendOnWeekly"
                        render={({ field }) => (
                          <Switch
                            checked={Boolean(field.value)}
                            onCheckedChange={field.onChange}
                            disabled={updateSettings.isPending}
                          />
                        )}
                      />
                    </div>
                    <div className="flex items-center justify-between gap-4 rounded-md border bg-background p-3">
                      <div className="space-y-1">
                        <p className="text-sm font-medium">Major change alerts</p>
                        <p className="text-sm text-muted-foreground">
                          Only trigger when KPIs move materially or risk status changes.
                        </p>
                      </div>
                      <Controller
                        control={form.control}
                        name="emailPreferences.sendOnMajorChange"
                        render={({ field }) => (
                          <Switch
                            checked={Boolean(field.value)}
                            onCheckedChange={field.onChange}
                            disabled={updateSettings.isPending}
                          />
                        )}
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="space-y-2">
                      <Label htmlFor="weeklyDay">Weekly send day</Label>
                      <Controller
                        control={form.control}
                        name="emailPreferences.weeklyDay"
                        render={({ field }) => (
                          <Select
                            value={field.value}
                            onValueChange={field.onChange}
                            disabled={updateSettings.isPending || !emailPreferences?.sendOnWeekly}
                          >
                            <SelectTrigger id="weeklyDay">
                              <SelectValue placeholder="Select a day" />
                            </SelectTrigger>
                            <SelectContent>
                              {EMAIL_DAYS.map((day) => (
                                <SelectItem key={day} value={day}>
                                  {capitalise(day)}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        )}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="sendTime">Send time</Label>
                      <Input
                        id="sendTime"
                        type="time"
                        step="60"
                        disabled={updateSettings.isPending || !emailPreferences?.sendOnWeekly}
                        {...form.register("emailPreferences.sendTime")}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="timezone">Timezone</Label>
                      <Input
                        id="timezone"
                        placeholder="Europe/London"
                        disabled={updateSettings.isPending}
                        {...form.register("emailPreferences.timezone")}
                      />
                      <p className="text-xs text-muted-foreground">
                        Use an IANA timezone identifier (e.g. Europe/London).
                      </p>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subjectTemplate">Subject format</Label>
                    <Input
                      id="subjectTemplate"
                      placeholder="[Report] {{title}} — {{date}}"
                      disabled={updateSettings.isPending}
                      {...form.register("emailPreferences.subjectTemplate")}
                    />
                    <p className="text-xs text-muted-foreground">
                      Available tokens: <code>{"{{title}}"}</code>, <code>{"{{date}}"}</code>, and <code>{"{{slug}}"}</code>.
                    </p>
                  </div>
                  {isAdmin && (
                    <div className="rounded-md border border-dashed bg-background/70 p-4">
                      <div className="flex flex-col gap-3 md:flex-row md:items-end md:justify-between">
                        <div className="space-y-1">
                          <p className="flex items-center gap-2 text-sm font-medium">
                            <MailCheck className="h-4 w-4" /> Send a test summary
                          </p>
                          <p className="text-sm text-muted-foreground">
                            We will email {data?.user?.email ?? "your account email"} via Resend using the template above.
                          </p>
                        </div>
                        <div className="flex flex-col gap-2 md:flex-row md:items-center">
                          <Input
                            value={testSlug}
                            onChange={(event) => setTestSlug(event.target.value)}
                            placeholder="report-slug"
                            className="md:w-60"
                            disabled={testEmail.isPending}
                          />
                          <Button
                            type="button"
                            onClick={() => testEmail.mutate(testSlug)}
                            disabled={testEmail.isPending || !testSlug.trim()}
                          >
                            {testEmail.isPending ? "Sending..." : "Send test"}
                            <SendHorizontal className="ml-2 h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                      {testResult && (
                        <Alert
                          className="mt-3"
                          variant={testResult.status === "success" ? "default" : "secondary"}
                        >
                          <MailCheck className="h-4 w-4" />
                          <AlertTitle>
                            {testResult.status === "success"
                              ? "Test email sent"
                              : "Delivery skipped by preferences"}
                          </AlertTitle>
                          <AlertDescription>
                            {testResult.subject ? `Subject: ${testResult.subject}` : "Subject will follow your template."}
                            <br />
                            {`Triggered ${formatDistanceToNow(new Date(testResult.sentAt), { addSuffix: true })}`}
                            {testResult.status === "success" && testResult.emailId
                              ? ` • Resend ID ${testResult.emailId}`
                              : null}
                            {testResult.status === "skipped" ? ` • ${testResult.reason}` : null}
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  )}
                </div>
                <div className="flex items-center justify-end gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => form.reset()}
                    disabled={updateSettings.isPending}
                  >
                    Reset
                  </Button>
                  <Button type="submit" disabled={updateSettings.isPending}>
                    {updateSettings.isPending ? "Saving..." : "Save changes"}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        )}

        {/* Email & Security Section */}
        {!isPending && !isError && data?.user && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Mail className="h-5 w-5" />
                Email & Security
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="rounded-md border bg-muted/40 p-4">
                  <p className="text-sm font-medium text-muted-foreground">Current Email</p>
                  <p className="text-lg font-semibold">{data.user.email || "Not available"}</p>
                </div>

                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="outline" className="w-full">
                      Change Email Address
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-4">
                    <ChangeEmailForm
                      currentEmail={data.user.email || ""}
                      onSubmit={changeEmail}
                      loading={loading === "changeEmail"}
                    />
                  </CollapsibleContent>
                </Collapsible>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default Settings;
