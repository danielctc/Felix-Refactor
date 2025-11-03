import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { composeSubjectFromBrief, buildDescriptiveSlug } from "@/features/reports/report-brief";
import { ChevronLeft, ChevronRight, Sparkles } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const wizardSchema = z.object({
  entity: z.string().min(2, "Entity name is required"),
  objective: z.string().min(5, "Please describe your objective"),
  audience: z.string().min(2, "Target audience is required"),
  timeframe: z.string().min(2, "Timeframe is required"),
  tone: z.string().default("Balanced"),
  language: z.string().default("English"),
  comparisonTargets: z.string().optional(),
  keyQuestions: z.string().optional(),
  additionalContext: z.string().optional(),
});

type WizardFormValues = z.infer<typeof wizardSchema>;

const TONES = ["Professional", "Balanced", "Technical", "Executive", "Casual"];
const LANGUAGES = ["English", "Spanish", "French", "German", "Chinese"];

export default function ReportWizard() {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { buildReport, isBuilding } = useReportBuilder();
  const [step, setStep] = useState(1);

  const form = useForm<WizardFormValues>({
    resolver: zodResolver(wizardSchema),
    defaultValues: {
      entity: "",
      objective: "",
      audience: "",
      timeframe: "",
      tone: "Balanced",
      language: "English",
      comparisonTargets: "",
      keyQuestions: "",
      additionalContext: "",
    },
  });

  const handleNext = async () => {
    const fields = step === 1 
      ? ["entity", "objective", "audience"] 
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
    try {
      const comparisonTargets = values.comparisonTargets
        ? values.comparisonTargets.split(",").map(t => t.trim()).filter(Boolean)
        : [];

      const brief = {
        entity: values.entity,
        objective: values.objective,
        audience: values.audience,
        timeframe: values.timeframe,
        tone: values.tone,
        language: values.language,
        comparisonTargets,
        keyQuestions: values.keyQuestions || "",
        additionalContext: values.additionalContext || "",
      };

      const subject = composeSubjectFromBrief(brief);
      const slug = buildDescriptiveSlug({
        title: values.entity,
        audience: values.audience,
        timeframe: values.timeframe,
        comparisonTargets,
      });

      const report = await buildReport({
        title: `${values.entity} - ${values.objective}`,
        slug,
        subject,
        reportType: comparisonTargets.length > 0 ? "comparison" : "vendor",
      });

      navigate(`/d/${report.slug}`);
    } catch (error) {
      console.error("Failed to build report:", error);
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="New Report"
        description="Build a custom report in 3 simple steps"
        className="report-wizard-page"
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
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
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
                          <FormLabel>What are you analyzing?</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Salesforce, AWS, Microsoft Teams"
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
                          <FormLabel>What's your objective?</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="e.g., Evaluate cloud migration options, Compare CRM solutions for SMBs"
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            What insights or decisions will this report support?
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
                          <FormLabel>Who's this for?</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., C-suite executives, IT managers, procurement team"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            The target audience will shape the tone and depth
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
                          <FormLabel>Timeframe</FormLabel>
                          <FormControl>
                            <Input
                              placeholder="e.g., Last 12 months, Q4 2024, Past year"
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
                              placeholder="e.g., Competitor A, Competitor B, Alternative solution"
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Comma-separated list of alternatives to compare against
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
                              placeholder="e.g., What are the TCO implications? How does it scale for enterprise use?"
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormDescription>
                            Specific questions the report should answer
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
                      Check your inputs and generate the report
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div className="space-y-4">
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
                    </div>

                    <FormField
                      control={form.control}
                      name="additionalContext"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Additional context (optional)</FormLabel>
                          <FormControl>
                            <Textarea
                              placeholder="Any other details we should consider?"
                              rows={3}
                              {...field}
                            />
                          </FormControl>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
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
                  <Button type="button" onClick={handleNext}>
                    Next
                    <ChevronRight className="ml-2 h-4 w-4" />
                  </Button>
                ) : (
                  <Button type="submit" disabled={isBuilding}>
                    {isBuilding ? "Generating..." : "Generate report"}
                    <Sparkles className="ml-2 h-4 w-4" />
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
