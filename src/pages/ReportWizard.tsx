import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import type { infer as ZodInfer } from "zod";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useControlFrames, type ControlFrameTemplate } from "@/features/control-frames";
import { useReportCosts } from "@/features/admin/report-costs/hooks";
import { composeSubjectFromBrief, buildDescriptiveSlug } from "@/features/reports/report-brief";
import { ChevronLeft, ChevronRight, Sparkles, Lock } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";

const wizardSchema = z.object({
  entity: z.string()
    .trim()
    .min(2, "Entity name must be at least 2 characters")
    .max(200, "Entity name must be less than 200 characters"),
  objective: z.string()
    .trim()
    .min(10, "Please describe your objective (at least 10 characters)")
    .max(500, "Objective must be less than 500 characters"),
  audience: z.string()
    .trim()
    .min(2, "Target audience must be at least 2 characters")
    .max(200, "Audience must be less than 200 characters"),
  timeframe: z.string()
    .trim()
    .min(2, "Timeframe must be at least 2 characters")
    .max(100, "Timeframe must be less than 100 characters"),
  tone: z.string().default("Balanced"),
  language: z.string().default("English"),
  technicalityLevel: z.number().min(0).max(100).default(50),
  comparisonTargets: z.string()
    .trim()
    .max(500, "Comparison targets must be less than 500 characters")
    .optional(),
  keyQuestions: z.string()
    .trim()
    .max(1000, "Key questions must be less than 1000 characters")
    .optional(),
  additionalContext: z.string()
    .trim()
    .max(1000, "Additional context must be less than 1000 characters")
    .optional(),
  isConfidential: z.boolean().default(false),
  detailLevel: z.enum(['brief', 'balanced', 'comprehensive']).default('balanced'),
});

type WizardFormValues = ZodInfer<typeof wizardSchema>;

const TONES = ["Professional", "Balanced", "Technical", "Executive", "Casual"];
const LANGUAGES = ["English", "Spanish", "French", "German", "Chinese"];

export default function ReportWizard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { buildReport, isBuilding } = useReportBuilder();
  const { data: controlFrames = [], isPending: isLoadingControlFrames } = useControlFrames();
  const { data: reportCosts = [] } = useReportCosts();
  const [step, setStep] = useState(1);
  const [selectedControlFrameId, setSelectedControlFrameId] = useState<string | null>(null);

  useEffect(() => {
    if (controlFrames.length === 0) return;

    setSelectedControlFrameId((current) => {
      if (current && controlFrames.some((frame) => frame.id === current)) {
        return current;
      }

      // Use the first available control frame as default
      const preferred = controlFrames[0];

      return preferred?.id ?? current;
    });
  }, [controlFrames]);

  const selectedControlFrame = useMemo<ControlFrameTemplate | null>(
    () => controlFrames.find((frame) => frame.id === selectedControlFrameId) ?? null,
    [controlFrames, selectedControlFrameId],
  );
  const hasControlFrameSelection = controlFrames.length === 0 || Boolean(selectedControlFrameId);

  const form = useForm<WizardFormValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      entity: "",
      objective: "",
      audience: "",
      timeframe: "",
      tone: "Balanced",
      language: "English",
      technicalityLevel: 50,
      comparisonTargets: "",
      keyQuestions: "",
      additionalContext: "",
      isConfidential: false,
      detailLevel: "balanced",
    },
  });

  const handleNext = async (e?: React.MouseEvent) => {
    e?.preventDefault(); // Prevent any form submission
    
    const fields = step === 1 
      ? ["entity", "objective", "audience", "technicalityLevel"] 
      : ["timeframe"];
    
    const isValid = await form.trigger(fields as any);
    if (isValid) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const onSubmit = async (values: WizardFormValues) => {
    console.log("🚀 [ReportWizard] onSubmit called", { step, values });
    
    // Only allow submission from step 3 with explicit button click
    if (step !== 3) {
      console.log("⚠️ [ReportWizard] Not on step 3, skipping submission", { currentStep: step });
      return;
    }
    
    try {
      console.log("📝 [ReportWizard] Processing form values...");
      
      // Sanitize and validate inputs
      const comparisonTargets = values.comparisonTargets
        ? values.comparisonTargets
            .split(",")
            .map(t => t.trim())
            .filter(Boolean)
            .slice(0, 10) // Limit to 10 comparison targets
        : [];

      const brief = {
        entity: values.entity.trim(),
        objective: values.objective.trim(),
        audience: values.audience.trim(),
        timeframe: values.timeframe.trim(),
        tone: values.tone,
        language: values.language,
        comparisonTargets,
        keyQuestions: values.keyQuestions?.trim() || "",
        additionalContext: values.additionalContext?.trim() || "",
        technicalityLevel: values.technicalityLevel,
      };

      console.log("📋 [ReportWizard] Brief composed", brief);

      const subject = composeSubjectFromBrief(brief);
      console.log("📌 [ReportWizard] Subject generated", { subject });
      
      const slug = buildDescriptiveSlug({
        title: values.entity.trim(),
        audience: values.audience.trim(),
        timeframe: values.timeframe.trim(),
        comparisonTargets,
      });
      console.log("🔗 [ReportWizard] Slug generated", { slug });

      // Add a timeout warning after 45 seconds
      const timeoutId = setTimeout(() => {
        toast({
          title: "Still generating...",
          description: "Large reports can take up to 60 seconds. Please wait a bit longer.",
        });
      }, 45000);

      try {
        if (!hasControlFrameSelection) {
          console.log("❌ [ReportWizard] No control frame selected");
          toast({
            title: "Select a control frame",
            description: "Choose a control frame before generating the report.",
            variant: "destructive",
          });
          return;
        }

        const reportOptions = {
          title: `${values.entity.trim()} - ${values.objective.trim()}`,
          slug,
          subject,
          reportType: comparisonTargets.length > 0 ? "comparison" : "vendor",
          isConfidential: values.isConfidential,
          brief,
          controlFrameId: selectedControlFrameId ?? undefined,
          detailLevel: values.detailLevel,
        };
        
        console.log("🔨 [ReportWizard] Calling buildReport with options:", reportOptions);

        const report = await buildReport(reportOptions);

        console.log("✅ [ReportWizard] Report built successfully", { report });
        
        clearTimeout(timeoutId);

        toast({
          title: "Report generated successfully",
          description: "Taking you to your report...",
        });

        console.log("🧭 [ReportWizard] Navigating to report", { slug: report.slug });
        navigate(`/d/${report.slug}`);
      } catch (buildError) {
        console.error("❌ [ReportWizard] Build error caught:", buildError);
        clearTimeout(timeoutId);
        throw buildError;
      }
    } catch (error) {
      console.error("💥 [ReportWizard] Top-level error:", error);
      toast({
        title: "Failed to generate report",
        description: error instanceof Error ? error.message : "Please try again or contact support if the issue persists",
        variant: "destructive",
      });
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="New Report"
        description="Build a custom report in 3 simple steps"
        className="report-wizard-page"
        breadcrumbs={[
          { label: "Reports", href: "/reports" },
          { label: "New Report" },
        ]}
        actions={
          <div className="flex items-center gap-2">
            {isBuilding && (
              <span className="text-sm text-muted-foreground">Generating report...</span>
            )}
            <Button 
              variant="outline" 
              onClick={() => {
                if (isBuilding) {
                  const confirmed = window.confirm(
                    "Report generation is in progress. Are you sure you want to leave? Your progress will be lost."
                  );
                  if (confirmed) {
                    navigate("/reports");
                  }
                } else {
                  navigate("/reports");
                }
              }}
            >
              Cancel
            </Button>
          </div>
        }
      >
        <div className="mx-auto max-w-3xl">
          {/* Progress indicator */}
          <div className="mb-8 flex items-center justify-center gap-2">
            {[1, 2, 3].map((stepNum) => (
              <div key={stepNum} className="flex items-center">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-full border-2 font-semibold transition-colors ${
                    stepNum === step
                      ? "border-primary bg-primary text-primary-foreground"
                      : stepNum < step
                      ? "border-primary bg-primary/20 text-primary"
                      : "border-muted-foreground/30 text-muted-foreground"
                  }`}
                >
                  {stepNum}
                </div>
                {stepNum < 3 && (
                  <div
                    className={`h-0.5 w-16 ${
                      stepNum < step ? "bg-primary" : "bg-muted-foreground/30"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>

          <Form {...form}>
            <form 
              onSubmit={form.handleSubmit(onSubmit)} 
              onKeyDown={(e) => {
                // Allow Enter in textareas for new lines
                if (e.key === 'Enter' && (e.target as HTMLElement).tagName === 'TEXTAREA') {
                  return;
                }
                // Prevent Enter key from accidentally submitting the form
                if (e.key === 'Enter') {
                  e.preventDefault();
                }
              }}
              className="space-y-6"
            >
              {/* Step 1: Basic Info */}
              {step === 1 && (
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Sparkles className="h-5 w-5 text-primary" />
                      Tell us about your report
                    </CardTitle>
                    <CardDescription>
                      Start with the basics - what are you analyzing and why?
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="entity"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>What are you analyzing? *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Salesforce, AWS, Microsoft Teams"
                              maxLength={200}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            The vendor, technology, or practice you want to analyze
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="objective"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>What's your objective? *</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., Evaluate cloud migration options for our enterprise, Compare CRM solutions for SMBs under $50k budget"
                              rows={3}
                              maxLength={500}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            What insights or decisions will this report support? (10-500 characters)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="audience"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Who's this for? *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., C-suite executives, IT managers, procurement team"
                              maxLength={200}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            The target audience will shape the tone and depth of analysis
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="technicalityLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Report complexity</FormLabel>
                          <FormControl>
                            <div className="space-y-3">
                              <Slider
                                value={[field.value]}
                                onValueChange={(value) => field.onChange(value[0])}
                                max={100}
                                step={1}
                                className="w-full"
                              />
                              <div className="flex justify-between text-xs text-muted-foreground">
                                <span>Simple & accessible</span>
                                <span className="font-medium text-foreground">{field.value}%</span>
                                <span>Technical & detailed</span>
                              </div>
                            </div>
                          </FormControl>
                          <FormDescription>
                            Adjust the level of technical detail in the report
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Step 2: Details */}
              {step === 2 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Add more context</CardTitle>
                    <CardDescription>
                      Help us tailor the analysis to your needs
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <FormField
                      control={form.control}
                      name="timeframe"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Timeframe *</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Last 12 months, Q4 2024, Past year"
                              maxLength={100}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            What time period should the analysis cover?
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="comparisonTargets"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Comparison targets (optional)</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., HubSpot, Zoho CRM, Pipedrive (max 10)"
                              maxLength={500}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Comma-separated list of alternatives to compare against (up to 10)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="keyQuestions"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Key questions (optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., What are the TCO implications? How does it scale for 1000+ users? What's the migration timeline?"
                              rows={3}
                              maxLength={1000}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Specific questions the report should answer (up to 1000 characters)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="grid gap-6 sm:grid-cols-2">
                      <FormField
                        control={form.control}
                        name="tone"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Tone</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {TONES.map((tone) => (
                                  <SelectItem key={tone} value={tone}>
                                    {tone}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />

                      <FormField
                        control={form.control}
                        name="language"
                        render={({ field }) => (
                          <FormItem>
                            <FormLabel>Language</FormLabel>
                            <Select onValueChange={field.onChange} defaultValue={field.value}>
                              <FormControl>
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                              </FormControl>
                              <SelectContent>
                                {LANGUAGES.map((lang) => (
                                  <SelectItem key={lang} value={lang}>
                                    {lang}
                                  </SelectItem>
                                ))}
                              </SelectContent>
                            </Select>
                            <FormMessage />
                          </FormItem>
                        )}
                      />
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Step 3: Review */}
              {step === 3 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Review & generate</CardTitle>
                    <CardDescription>
                      Check your inputs before generating the report
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Control frame</Label>
                      <Select
                        value={selectedControlFrameId ?? ""}
                        onValueChange={(value) => setSelectedControlFrameId(value)}
                        disabled={isBuilding || isLoadingControlFrames}
                      >
                        <SelectTrigger>
                          <SelectValue
                            placeholder={
                              isLoadingControlFrames ? "Loading control frames" : "Select control frame"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {controlFrames.map((frame) => (
                            <SelectItem key={frame.id} value={frame.id}>
                              {frame.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {selectedControlFrame?.description ? (
                        <p className="text-sm text-muted-foreground">
                          {selectedControlFrame.description}
                        </p>
                      ) : null}
                    </div>

                    <FormField
                      control={form.control}
                      name="detailLevel"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Report detail level</FormLabel>
                          <div className="grid gap-3 sm:grid-cols-3">
                            {(['brief', 'balanced', 'comprehensive'] as const).map((level) => {
                              const cost = reportCosts.find(
                                c => c.detail_level === level && c.enabled
                              );
                              const baseCredits = cost?.base_credits || 1;
                              const rubePerInsightCredits = cost?.rube_per_insight_credits || 0.1;
                              
                              const descriptions = {
                                brief: 'Quick overview with key insights',
                                balanced: 'Comprehensive analysis with moderate depth',
                                comprehensive: 'Extensive deep-dive with maximum detail'
                              };

                              return (
                                <Card
                                  key={level}
                                  className={`cursor-pointer transition-all hover:border-primary ${
                                    field.value === level
                                      ? 'border-primary bg-primary/5 ring-2 ring-primary ring-offset-2'
                                      : 'border-muted'
                                  }`}
                                  onClick={() => field.onChange(level)}
                                >
                                  <CardContent className="p-4">
                                    <div className="space-y-2">
                                      <div className="flex items-center justify-between">
                                        <h4 className="font-semibold capitalize">{level}</h4>
                                        <Badge variant={field.value === level ? 'default' : 'outline'}>
                                          {baseCredits} {baseCredits === 1 ? 'credit' : 'credits'}
                                        </Badge>
                                      </div>
                                      <p className="text-xs text-muted-foreground">
                                        {descriptions[level]}
                                      </p>
                                      {rubePerInsightCredits > 0 && (
                                        <p className="text-xs text-muted-foreground italic">
                                          +{rubePerInsightCredits} credit per AI insight
                                        </p>
                                      )}
                                    </div>
                                  </CardContent>
                                </Card>
                              );
                            })}
                          </div>
                          <FormDescription>
                            Choose the level of detail and depth for your report
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <div className="rounded-lg border bg-muted/50 p-4 space-y-4">
                      <div>
                        <h4 className="mb-1 font-medium text-sm">Entity</h4>
                        <p className="text-muted-foreground">{form.getValues("entity")}</p>
                      </div>
                      <div>
                        <h4 className="mb-1 font-medium text-sm">Objective</h4>
                        <p className="text-muted-foreground">{form.getValues("objective")}</p>
                      </div>
                      <div>
                        <h4 className="mb-1 font-medium text-sm">Audience</h4>
                        <p className="text-muted-foreground">{form.getValues("audience")}</p>
                      </div>
                      <div>
                        <h4 className="mb-1 font-medium text-sm">Timeframe</h4>
                        <p className="text-muted-foreground">{form.getValues("timeframe")}</p>
                      </div>
                      {selectedControlFrame ? (
                        <div>
                          <h4 className="mb-1 font-medium text-sm">Control frame</h4>
                          <p className="text-muted-foreground">{selectedControlFrame.name}</p>
                        </div>
                      ) : null}
                      <div>
                        <h4 className="mb-1 font-medium text-sm">Detail level</h4>
                        <p className="text-muted-foreground capitalize">
                          {form.getValues("detailLevel")}
                          {(() => {
                            const cost = reportCosts.find(
                              c => c.detail_level === form.getValues("detailLevel") && c.enabled
                            );
                            return cost ? ` (${cost.base_credits} ${cost.base_credits === 1 ? 'credit' : 'credits'})` : '';
                          })()}
                        </p>
                      </div>
                      <div>
                        <h4 className="mb-1 font-medium text-sm">Report complexity</h4>
                        <p className="text-muted-foreground">
                          {form.getValues("technicalityLevel")}% ({form.getValues("technicalityLevel") < 30 ? "Simple" : form.getValues("technicalityLevel") < 70 ? "Balanced" : "Technical"})
                        </p>
                      </div>
                      {form.getValues("comparisonTargets") && (
                        <div>
                          <h4 className="mb-1 font-medium text-sm">Comparing with</h4>
                          <div className="flex flex-wrap gap-2">
                            {form.getValues("comparisonTargets")?.split(",").map((target, idx) => (
                              <Badge key={idx} variant="secondary">
                                {target.trim()}
                              </Badge>
                            ))}
                          </div>
                        </div>
                      )}
                      {form.getValues("keyQuestions") && (
                        <div>
                          <h4 className="mb-1 font-medium text-sm">Key Questions</h4>
                          <p className="text-muted-foreground text-sm">{form.getValues("keyQuestions")}</p>
                        </div>
                      )}
                      <div className="grid gap-4 sm:grid-cols-2">
                        <div>
                          <h4 className="mb-1 font-medium text-sm">Tone</h4>
                          <p className="text-muted-foreground text-sm">{form.getValues("tone")}</p>
                        </div>
                        <div>
                          <h4 className="mb-1 font-medium text-sm">Language</h4>
                          <p className="text-muted-foreground text-sm">{form.getValues("language")}</p>
                        </div>
                      </div>
                    </div>

                    <FormField
                      control={form.control}
                      name="additionalContext"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Additional context (optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Any constraints, requirements, or special considerations? (e.g., budget limits, existing infrastructure, compliance needs)"
                              rows={4}
                              maxLength={1000}
                              disabled={isBuilding}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Add any final context or requirements (up to 1000 characters)
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="isConfidential"
                      render={({ field }) => (
                        <FormItem className="flex flex-row items-start space-x-3 space-y-0 rounded-md border p-4 bg-muted/50">
                          <FormControl>
                            <Checkbox
                              checked={field.value}
                              onCheckedChange={field.onChange}
                              disabled={isBuilding}
                            />
                          </FormControl>
                          <div className="space-y-1 leading-none">
                            <FormLabel className="flex items-center gap-2 cursor-pointer">
                              <Lock className="h-4 w-4" />
                              Keep this report confidential
                            </FormLabel>
                            <FormDescription>
                              Confidential reports are only visible to you. Uncheck to make it visible to your team.
                            </FormDescription>
                          </div>
                        </FormItem>
                      )}
                    />

                    {isBuilding && (
                      <div className="rounded-lg border bg-primary/5 p-4">
                        <div className="flex items-center gap-3">
                          <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                          <div className="flex-1 space-y-1">
                            <p className="font-medium text-sm">Generating your report...</p>
                            <p className="text-muted-foreground text-xs">
                              This may take 30-60 seconds. Our AI is analyzing your requirements and building a comprehensive report.
                            </p>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={() => {
                              const confirmed = window.confirm(
                                "Are you sure you want to cancel? The report generation will be interrupted and your progress will be lost."
                              );
                              if (confirmed) {
                                navigate("/reports");
                              }
                            }}
                          >
                            Stop & Exit
                          </Button>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Navigation buttons */}
              <div className="flex items-center justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBack}
                  disabled={step === 1 || isBuilding}
                  className={step === 1 ? "invisible" : ""}
                >
                  <ChevronLeft className="mr-2 h-4 w-4" />
                  Back
                </Button>

                {step < 3 ? (
                  <Button 
                    type="button" 
                    onClick={(e) => {
                      e.preventDefault();
                      handleNext(e);
                    }} 
                    disabled={isBuilding}
                  >
                    Next
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" disabled={isBuilding || !hasControlFrameSelection} size="lg">
                    {isBuilding ? (
                      <>
                        <div className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                        Generating report...
                      </>
                    ) : (
                      <>
                        Generate report
                        <Sparkles className="ml-2 h-4 w-4" />
                      </>
                    )}
                  </Button>
                )}
              </div>
            </form>
          </Form>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
