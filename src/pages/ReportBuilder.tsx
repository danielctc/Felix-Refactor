import { useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { z } from "zod";
import type { infer as ZodInfer } from "zod";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { DashboardLayout } from "@/components/DashboardLayout";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

const slugify = (value: string) =>
  value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

const comparisonWeightsSchema = z
  .object({
    capability: z.coerce.number().min(0).max(100),
    cost: z.coerce.number().min(0).max(100),
    security: z.coerce.number().min(0).max(100),
    integration: z.coerce.number().min(0).max(100),
    operability: z.coerce.number().min(0).max(100),
  })
  .superRefine((weights, ctx) => {
    const total = Object.values(weights).reduce((sum, value) => sum + value, 0);
    if (total !== 100) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["operability"],
        message: "Weights must total 100 to guide the comparison panel.",
      });
    }
  });

const contextItemSchema = z
  .object({
    id: z.string().optional(),
    title: z.string().optional(),
    sourceUrl: z.string().optional(),
    capturedAt: z.string().optional(),
    excerpt: z.string().optional(),
    tags: z.string().optional(),
  })
  .superRefine((item, ctx) => {
    const hasAnyValue = Object.values(item).some(
      (value) => typeof value === "string" && value.trim().length > 0,
    );

    if (!hasAnyValue) return;

    if (!item.title || item.title.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["title"],
        message: "Title is required when adding context.",
      });
    }

    if (!item.sourceUrl || item.sourceUrl.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["sourceUrl"],
        message: "Source URL is required when adding context.",
      });
    } else {
      try {
        // eslint-disable-next-line no-new
        new URL(item.sourceUrl);
      } catch (error) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["sourceUrl"],
          message: "Enter a valid URL (https://...) for context sources.",
        });
      }
    }

    if (!item.capturedAt || item.capturedAt.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["capturedAt"],
        message: "Captured date helps the analysis engine prioritise fresh evidence.",
      });
    }

    if (!item.excerpt || item.excerpt.trim().length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["excerpt"],
        message: "Add a supporting excerpt so the system can cite it.",
      });
    }

    if (!item.tags || item.tags.split(",").map((tag) => tag.trim()).filter(Boolean).length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["tags"],
        message: "Provide at least one tag to classify this evidence.",
      });
    }
  });

const formSchema = z
  .object({
    subjectType: z.enum(["vendor", "technology", "practice", "comparison"]),
    subjectName: z.string().min(3, "Subject name is required."),
    slug: z
      .string()
      .min(3, "Slug must be at least 3 characters.")
      .regex(/^[a-z0-9-]+$/, "Only lowercase letters, numbers, and hyphens are allowed."),
    subjectSynonyms: z.string().optional(),
    subjectScope: z.string().optional(),
    subjectRegion: z.string().min(2, "Region helps tailor the narrative."),
    subjectTimeframe: z.string().optional(),
    technologyFocus: z
      .string()
      .min(
        10,
        "Outline the primary technology question so the analysis engine knows where to focus.",
      ),
    comparisonEntities: z.string().optional(),
    comparisonWeights: comparisonWeightsSchema,
    dataMode: z.enum(["light", "rich"]),
    pilotScope: z.string().optional(),
    sentimentLookback: z
      .coerce
      .number({ invalid_type_error: "Lookback must be a number." })
      .min(30, "Lookback must be at least 30 days.")
      .max(365, "Lookback cannot exceed 365 days."),
    sentimentPlatforms: z
      .string()
      .min(1, "List at least one platform for sentiment scanning."),
    sheetUrl: z
      .string()
      .url("Enter a valid Google Sheet URL.")
      .optional()
      .or(z.literal("")),
    sheetRanges: z.string().optional(),
    systemPromptOverride: z.string().optional(),
    contextItems: z.array(contextItemSchema).default([]),
  })
  .refine(
    (values) => {
      if (values.subjectType !== "comparison") return true;
      const entities = values.comparisonEntities
        ?.split(",")
        .map((item) => item.trim())
        .filter(Boolean);
      return entities && entities.length >= 2;
    },
    {
      path: ["comparisonEntities"],
      message: "Provide at least two vendors separated by commas.",
    },
  );

type FormValues = ZodInfer<typeof formSchema>;

type BuildResponse = {
  slug: string;
  etag?: string;
  prompt_version?: number;
  prompt_sha256?: string;
};

const DEFAULT_COMPARISON_WEIGHTS = {
  capability: 25,
  cost: 20,
  security: 20,
  integration: 20,
  operability: 15,
};

const createDefaultFormValues = (): FormValues => ({
  subjectType: "comparison",
  subjectName: "",
  slug: "",
  subjectSynonyms: "",
  subjectScope: "",
  subjectRegion: "UK",
  subjectTimeframe: "",
  technologyFocus: "",
  comparisonEntities: "",
  comparisonWeights: { ...DEFAULT_COMPARISON_WEIGHTS },
  dataMode: "light",
  pilotScope: "",
  sentimentLookback: 90,
  sentimentPlatforms: "reddit",
  sheetUrl: "",
  sheetRanges: "",
  systemPromptOverride: "",
  contextItems: [],
});

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const isValidReportType = (
  value: string | null,
): value is FormValues["subjectType"] =>
  value === "comparison" || value === "vendor" || value === "technology" || value === "practice";

const ReportBuilder = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [slugManuallyEdited, setSlugManuallyEdited] = useState(false);

  const form = useForm<FormValues>({
    resolver: zodResolver(formSchema),
    defaultValues: createDefaultFormValues(),
  });

  const { fields, append, remove } = useFieldArray({
    control: form.control,
    name: "contextItems",
  });

  const lastAppliedPrefill = useRef<string | null>(null);

  const subjectName = form.watch("subjectName");

  useEffect(() => {
    if (!slugManuallyEdited) {
      const generated = slugify(subjectName);
      form.setValue("slug", generated);
    }
  }, [subjectName, slugManuallyEdited, form]);

  useEffect(() => {
    const query = searchParams.toString();
    if (!query) return;
    if (lastAppliedPrefill.current === query) return;

    const baseValues = createDefaultFormValues();

    const typeParam = searchParams.get("type") ?? searchParams.get("prefill");
    if (isValidReportType(typeParam)) {
      baseValues.subjectType = typeParam;
    }

    const nameParam = searchParams.get("name");
    if (nameParam) {
      baseValues.subjectName = nameParam;
    }

    const regionParam = searchParams.get("region");
    if (regionParam) {
      baseValues.subjectRegion = regionParam;
    }

    const focusParam = searchParams.get("focus");
    if (focusParam) {
      baseValues.technologyFocus = focusParam;
    }

    const modeParam = searchParams.get("mode");
    if (modeParam === "light" || modeParam === "rich") {
      baseValues.dataMode = modeParam;
    }

    const timeframeParam = searchParams.get("timeframe");
    if (timeframeParam) {
      baseValues.subjectTimeframe = timeframeParam;
    }

    const synonymsParam = searchParams.get("synonyms");
    if (synonymsParam) {
      baseValues.subjectSynonyms = synonymsParam;
    }

    const pilotParam = searchParams.get("pilot");
    if (pilotParam) {
      baseValues.pilotScope = pilotParam;
    }

    const platformsParam = searchParams.get("platforms");
    if (platformsParam) {
      baseValues.sentimentPlatforms = platformsParam;
    }

    const lookbackParam = searchParams.get("lookback");
    if (lookbackParam) {
      const parsed = Number.parseInt(lookbackParam, 10);
      if (!Number.isNaN(parsed)) {
        baseValues.sentimentLookback = clamp(parsed, 30, 365);
      }
    }

    const entitiesParam = searchParams.get("entities");
    if (entitiesParam && baseValues.subjectType === "comparison") {
      baseValues.comparisonEntities = entitiesParam;
    }

    const slugParam = searchParams.get("slug");
    if (slugParam) {
      baseValues.slug = slugParam;
      setSlugManuallyEdited(true);
    } else {
      setSlugManuallyEdited(false);
    }

    form.reset(baseValues);
    lastAppliedPrefill.current = query;
  }, [form, searchParams]);

  const isComparison = form.watch("subjectType") === "comparison";
  const isSubmitting = form.formState.isSubmitting;

  const helperSummary = useMemo(
    () =>
      `Structure the inputs exactly how the report pipeline expects them. Subject metadata, comparison targets, and focus areas are stitched into the build payload without further editing.`,
    [],
  );

  const handleSubmit = async (values: FormValues) => {
    const slug = values.slug.trim();
    const storedPath = `dashboards/${slug}.json`;

    const synonyms = values.subjectSynonyms
      ?.split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const pilotScope = values.pilotScope
      ?.split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const sentimentPlatforms = values.sentimentPlatforms
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);

    const comparisonEntities = values.subjectType === "comparison"
      ? values.comparisonEntities
          ?.split(",")
          .map((item) => item.trim())
          .filter(Boolean)
      : undefined;

    const subjectPayload: Record<string, unknown> = {
      type: values.subjectType,
      name: values.subjectName.trim(),
      region: values.subjectRegion.trim(),
      focus: values.technologyFocus.trim(),
      data_mode: values.dataMode,
    };

    if (synonyms && synonyms.length > 0) subjectPayload.synonyms = synonyms;
    if (values.subjectScope?.trim()) subjectPayload.scope = values.subjectScope.trim();
    if (values.subjectTimeframe?.trim()) {
      subjectPayload.timeframe = values.subjectTimeframe.trim();
    }
    if (pilotScope && pilotScope.length > 0) {
      subjectPayload.pilot_scope = pilotScope;
    }
    if (comparisonEntities && comparisonEntities.length > 0) {
      subjectPayload.comparison = {
        entities: comparisonEntities,
      };
    }

    const context = values.contextItems
      .map((item, index) => {
        if (!item.title || item.title.trim().length === 0) return null;
        if (!item.sourceUrl || item.sourceUrl.trim().length === 0) return null;
        if (!item.excerpt || item.excerpt.trim().length === 0) return null;

        const tags = item.tags
          ?.split(",")
          .map((tag) => tag.trim())
          .filter(Boolean);

        if (!tags || tags.length === 0) return null;

        return {
          id: item.id?.trim() || `ctx_${index + 1}`,
          title: item.title.trim(),
          source_url: item.sourceUrl.trim(),
          captured_at: item.capturedAt?.trim() || new Date().toISOString(),
          excerpt: item.excerpt.trim(),
          tags,
        };
      })
      .filter((item): item is NonNullable<typeof item> => Boolean(item));

    const sheetOverride = values.sheetUrl
      ? JSON.stringify({
          url: values.sheetUrl,
          ranges: values.sheetRanges
            ?.split(",")
            .map((range) => range.trim())
            .filter(Boolean),
        })
      : undefined;

    const sentimentOptions = sentimentPlatforms.length > 0
      ? {
          lookback_days: values.sentimentLookback,
          platforms: sentimentPlatforms,
        }
      : undefined;

    const payload: Record<string, unknown> = {
      slug,
      subject: JSON.stringify(subjectPayload, null, 2),
      report_type: values.subjectType,
    };

    if (context.length > 0) payload.context = context;
    if (values.systemPromptOverride?.trim()) {
      payload.system_prompt_override = values.systemPromptOverride.trim();
    }
    if (values.subjectType === "comparison") {
      payload.comparison_weights = values.comparisonWeights;
    }
    if (sheetOverride) payload.sheet_override = sheetOverride;
    if (sentimentOptions) payload.sentiment_options = sentimentOptions;

    try {
      // Get current user for RLS policy
      const { data: { user } } = await supabase.auth.getUser();
      
      if (!user) {
        throw new Error("You must be logged in to build reports");
      }

      const { error: upsertError } = await supabase
        .from("report")
        .upsert(
          {
            slug,
            stored_path: storedPath,
            file_status: "building",
            user_id: user.id,
          },
          { onConflict: "slug" },
        );

      if (upsertError) {
        throw upsertError;
      }

      const { data, error } = await supabase.functions.invoke<BuildResponse>(
        "build",
        { body: payload },
      );

      if (error) {
        throw error;
      }

      const buildResult = data as BuildResponse | null;
      const etag = buildResult?.etag ?? null;

      const { error: reportUpdateError } = await supabase
        .from("report")
        .upsert(
          {
            slug,
            stored_path: storedPath,
            file_status: "ready",
            file_sha256: etag,
            user_id: user.id,
          },
          { onConflict: "slug" },
        );

      if (reportUpdateError) {
        throw reportUpdateError;
      }

      toast.success("Report build started. Redirecting to the dashboard view...");
      navigate(`/d/${slug}`);
    } catch (error) {
      // Get user again for error handling
      const { data: { user } } = await supabase.auth.getUser();
      
      await supabase
        .from("report")
        .upsert(
          {
            slug,
            stored_path: storedPath,
            file_status: "failed",
            user_id: user?.id,
          },
          { onConflict: "slug" },
        );

      const message =
        error instanceof Error ? error.message : "Something went wrong while building the report.";
      toast.error(message);
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-bold">Report builder</h1>
          <p className="text-muted-foreground max-w-2xl">{helperSummary}</p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Build inputs</CardTitle>
            <CardDescription>
              Define the subject, comparison parameters, and evidence so the universal prompt can assemble a build-ready payload.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleSubmit)} className="space-y-8">
                <section className="space-y-6">
                  <div className="space-y-2">
                    <h2 className="text-xl font-semibold">Subject fundamentals</h2>
                    <p className="text-sm text-muted-foreground">
                      Keep names concise and UK focused. Synonyms help the system cross-reference context snippets.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="subjectType"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subject type</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Select a subject type" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="vendor">Vendor</SelectItem>
                              <SelectItem value="technology">Technology</SelectItem>
                              <SelectItem value="practice">Practice</SelectItem>
                              <SelectItem value="comparison">Comparison</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Aligns with the system prompt types (vendor, technology, practice, comparison).
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="subjectName"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Subject name</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. AWS vs Azure hybrid workloads" {...field} />
                          </FormControl>
                          <FormDescription>
                            This is injected directly into the subject JSON for the prompt.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="slug"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Slug</FormLabel>
                          <div className="flex items-center gap-2">
                            <FormControl>
                              <Input
                                placeholder="aws-vs-azure"
                                {...field}
                                onChange={(event) => {
                                  setSlugManuallyEdited(true);
                                  field.onChange(event);
                                }}
                              />
                            </FormControl>
                            <Button
                              type="button"
                              variant="outline"
                              onClick={() => {
                                const generated = slugify(form.getValues("subjectName"));
                                form.setValue("slug", generated);
                                setSlugManuallyEdited(false);
                              }}
                            >
                              Regenerate
                            </Button>
                          </div>
                          <FormDescription>
                            Used for the dashboard URL and report record. Lowercase with hyphens.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="subjectRegion"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Primary region</FormLabel>
                          <FormControl>
                            <Input placeholder="UK" {...field} />
                          </FormControl>
                          <FormDescription>
                            Defaults to UK to match the audience instructions.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="subjectSynonyms"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Synonyms</FormLabel>
                          <FormControl>
                            <Input placeholder="Comma-separated alternative names" {...field} />
                          </FormControl>
                          <FormDescription>
                            Helps match context sources and platform aliases.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="subjectScope"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Scope (optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. public sector workloads" {...field} />
                          </FormControl>
                          <FormDescription>
                            Provide coverage boundaries such as sector, workload, or audience.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="subjectTimeframe"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Timeframe (optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="e.g. 2025 planning horizon" {...field} />
                          </FormControl>
                          <FormDescription>
                            Adds temporal framing for the analysis and recommendations.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="technologyFocus"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Technology focus</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Describe the core technology questions or capabilities to emphasise."
                              className="min-h-[96px]"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Drives the hero summary and downstream sections in the universal prompt.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                </section>

                {isComparison && (
                  <section className="space-y-6">
                    <Separator />
                    <div className="space-y-2">
                      <h2 className="text-xl font-semibold">Vendor comparison</h2>
                      <p className="text-sm text-muted-foreground">
                        List the providers being compared and how strongly to weight each evaluation pillar.
                      </p>
                    </div>
                    <FormField
                      control={form.control}
                      name="comparisonEntities"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Vendors</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="Comma-separated list, e.g. AWS, Microsoft Azure, Google Cloud"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Minimum two vendors. These flow into the comparison prompt block.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                      <FormField
                        control={form.control}
                        name="comparisonWeights.capability"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Capability weight</FormLabel>
                            <FormControl>
                              <Input type="number" min={0} max={100} {...field} />
                            </FormControl>
                            <FormDescription>
                              Weight for solution breadth, depth, and roadmap confidence.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="comparisonWeights.cost"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Cost weight</FormLabel>
                            <FormControl>
                              <Input type="number" min={0} max={100} {...field} />
                            </FormControl>
                            <FormDescription>
                              Total cost of ownership including migration considerations.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="comparisonWeights.security"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Security weight</FormLabel>
                            <FormControl>
                              <Input type="number" min={0} max={100} {...field} />
                            </FormControl>
                            <FormDescription>
                              Risk posture, compliance, and response readiness.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="comparisonWeights.integration"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Integration weight</FormLabel>
                            <FormControl>
                              <Input type="number" min={0} max={100} {...field} />
                            </FormControl>
                            <FormDescription>
                              Ecosystem fit, partner tooling, and interoperability.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                      <FormField
                        control={form.control}
                        name="comparisonWeights.operability"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Operability weight</FormLabel>
                            <FormControl>
                              <Input type="number" min={0} max={100} {...field} />
                            </FormControl>
                            <FormDescription>
                              Day-two operations, automation, and support expectations.
                            </FormDescription>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Ensure the weights sum to 100. They are inserted verbatim into the comparison metadata block.
                    </p>
                  </section>
                )}

                <section className="space-y-6">
                  <Separator />
                  <div className="space-y-2">
                    <h2 className="text-xl font-semibold">Evidence & context</h2>
                    <p className="text-sm text-muted-foreground">
                      Add curated context items so the engine can cite verifiable UK sources. Leave blank to build from stored dashboards.
                    </p>
                  </div>
                  <div className="space-y-4">
                    {fields.map((field, index) => (
                      <Card key={field.id} className="border-dashed">
                        <CardHeader className="flex flex-row items-center justify-between space-y-0">
                          <div>
                            <CardTitle className="text-base">Context item #{index + 1}</CardTitle>
                            <CardDescription>
                              Complete every field so the evidence passes validation.
                            </CardDescription>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => remove(index)}
                          >
                            Remove
                          </Button>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid gap-4 md:grid-cols-2">
                            <FormField
                              control={form.control}
                              name={`contextItems.${index}.id` as const}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Context ID</FormLabel>
                                  <FormControl>
                                    <Input placeholder={`ctx_${index + 1}`} {...field} />
                                  </FormControl>
                                  <FormDescription>
                                    Unique identifier used in citations (e.g. ctx_{index + 1}).
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                            <FormField
                              control={form.control}
                              name={`contextItems.${index}.capturedAt` as const}
                              render={({ field }) => (
                                <FormItem>
                                  <FormLabel>Captured at</FormLabel>
                                  <FormControl>
                                    <Input placeholder="2025-01-10" {...field} />
                                  </FormControl>
                                  <FormDescription>
                                    ISO date or timestamp when the source was captured.
                                  </FormDescription>
                                  <FormMessage />
                                </FormItem>
                              )}
                            />
                          </div>
                          <FormField
                            control={form.control}
                            name={`contextItems.${index}.title` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Title</FormLabel>
                                <FormControl>
                                  <Input placeholder="Source title" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`contextItems.${index}.sourceUrl` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Source URL</FormLabel>
                                <FormControl>
                                  <Input placeholder="https://" {...field} />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`contextItems.${index}.excerpt` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Excerpt</FormLabel>
                                <FormControl>
                                  <Textarea
                                    placeholder="Pull the relevant quote that backs the narrative."
                                    className="min-h-[80px]"
                                    {...field}
                                  />
                                </FormControl>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                          <FormField
                            control={form.control}
                            name={`contextItems.${index}.tags` as const}
                            render={({ field }) => (
                              <FormItem>
                                <FormLabel>Tags</FormLabel>
                                <FormControl>
                                  <Input placeholder="Comma-separated tags" {...field} />
                                </FormControl>
                                <FormDescription>
                                  Helps route the evidence to KPIs, risk, or sentiment sections.
                                </FormDescription>
                                <FormMessage />
                              </FormItem>
                            )}
                          />
                        </CardContent>
                      </Card>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() =>
                        append({ id: "", title: "", sourceUrl: "", capturedAt: "", excerpt: "", tags: "" })
                      }
                    >
                      Add context item
                    </Button>
                  </div>
                </section>

                <section className="space-y-6">
                  <Separator />
                  <div className="space-y-2">
                    <h2 className="text-xl font-semibold">Advanced options</h2>
                    <p className="text-sm text-muted-foreground">
                      Optional controls for sheet overrides, sentiment scanning, or direct system prompt edits.
                    </p>
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="dataMode"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Data mode</FormLabel>
                          <Select onValueChange={field.onChange} value={field.value}>
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Choose data mode" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              <SelectItem value="light">Light</SelectItem>
                              <SelectItem value="rich">Rich</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Tells the engine whether to expect qualitative (light) or metric-heavy (rich) responses.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="pilotScope"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Pilot scope (optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Comma-separated pilot teams or regions" {...field} />
                          </FormControl>
                          <FormDescription>
                            Guides the pilot_or_eval_plan suggestions in the generated JSON.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="sentimentLookback"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sentiment lookback (days)</FormLabel>
                          <FormControl>
                            <Input type="number" min={30} max={365} {...field} />
                          </FormControl>
                          <FormDescription>
                            Default is 90 days to satisfy the system prompt requirement for Reddit coverage.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="sentimentPlatforms"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sentiment platforms</FormLabel>
                          <FormControl>
                            <Input placeholder="reddit, linkedin" {...field} />
                          </FormControl>
                          <FormDescription>
                            Provide comma-separated platforms. Reddit is required for compatibility with the sentiment pipeline.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <div className="grid gap-4 md:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="sheetUrl"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sheet override URL (optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="https://docs.google.com/spreadsheets/..." {...field} />
                          </FormControl>
                          <FormDescription>
                            Provide a Google Sheet URL if the prompt should pull structured metrics.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                    <FormField
                      control={form.control}
                      name="sheetRanges"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Sheet ranges (optional)</FormLabel>
                          <FormControl>
                            <Input placeholder="Sheet1!A1:D20, Sheet2!B1:C10" {...field} />
                          </FormControl>
                          <FormDescription>
                            Comma-separated A1 ranges that the engine should ingest from the sheet.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>
                  <FormField
                    control={form.control}
                    name="systemPromptOverride"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>System prompt override (optional)</FormLabel>
                        <FormControl>
                          <Textarea
                            placeholder="Paste a full prompt override to temporarily supersede the stored universal prompt."
                            className="min-h-[120px]"
                            {...field}
                          />
                        </FormControl>
                        <FormDescription>
                          Leave blank to use the managed universal prompt resolved by the edge function.
                        </FormDescription>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </section>

                <Separator />

                <div className="flex items-center justify-end gap-2">
                  <Button type="submit" disabled={isSubmitting}>
                    {isSubmitting ? "Building report..." : "Build report"}
                  </Button>
                </div>
              </form>
            </Form>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
};

export default ReportBuilder;
