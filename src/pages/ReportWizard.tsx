import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useToast } from "@/hooks/use-toast";
import {
  ReportTypeSelector,
  ComparisonReportForm,
  comparisonReportSchema,
  type ComparisonReportFormValues,
  useUrlPrefill,
} from "@/features/report-wizard";

export default function ReportWizard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { buildReport, isBuilding } = useReportBuilder();
  const [step, setStep] = useState(0);
  const [reportType, setReportType] = useState<string>();

  const form = useForm<ComparisonReportFormValues>({
    resolver: zodResolver(comparisonReportSchema),
    defaultValues: {
      reportName: "",
      entities: [],
      dimensions: [],
      audience: "technical",
      tone: "professional",
      language: "English",
      detailLevel: "balanced",
      timeframe: "90",
      isConfidential: false,
    },
  });

  // Pre-fill from URL
  useUrlPrefill(form);

  // Auto-detect report type from URL
  useEffect(() => {
    const typeParam = searchParams.get("type");
    if (typeParam && !reportType) {
      setReportType(typeParam);
      setStep(1);
    }
  }, [searchParams, reportType]);

  const handleNext = async () => {
    let fieldsToValidate: (keyof ComparisonReportFormValues)[] = [];

    if (step === 1) {
      fieldsToValidate = ["reportName", "entities", "dimensions"];
    } else if (step === 2) {
      // Optional fields, can skip validation
    }

    const isValid = await form.trigger(fieldsToValidate);
    if (isValid) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const onSubmit = async (data: ComparisonReportFormValues) => {
    try {
      // Build the report brief from form data
      const brief = `# Comparison Report: ${data.reportName}

## Entities to Compare
${data.entities.join(", ")}

## Comparison Dimensions
${data.dimensions.join(", ")}

## Context
${data.industry ? `Industry: ${data.industry}` : ""}
${data.teamSize ? `Team Size: ${data.teamSize}` : ""}
${data.budgetMin || data.budgetMax ? `Budget Range: $${data.budgetMin || 0} - $${data.budgetMax || "unlimited"}` : ""}

## Key Questions
${data.keyQuestions || "Standard comparison analysis"}

## Additional Context
${data.additionalContext || "None provided"}

## Requirements
- Audience: ${data.audience}
- Detail Level: ${data.detailLevel}
- Timeframe: ${data.timeframe} days
- Confidential: ${data.isConfidential ? "Yes" : "No"}`;

      const subject = `Comparison: ${data.entities.join(" vs ")}`;
      const slug = `comparison-${data.entities.join("-").toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

      const detailLevelMap = {
        concise: "brief",
        balanced: "balanced",
        comprehensive: "comprehensive",
      } as const;

      const report = await buildReport({
        title: data.reportName,
        slug,
        subject,
        brief: {
          entity: data.entities.join(", "),
          objective: `Compare ${data.entities.join(", ")} across ${data.dimensions.join(", ")}`,
          audience: data.audience,
          timeframe: data.timeframe,
          tone: data.tone,
          language: data.language,
          comparisonTargets: data.entities,
          keyQuestions: data.keyQuestions || "",
          additionalContext: data.additionalContext || "",
          technicalityLevel: 50,
        },
        detailLevel: detailLevelMap[data.detailLevel],
        isConfidential: data.isConfidential,
      });

      if (report) {
        toast({
          title: "Report generated!",
          description: "Your comparison report has been created successfully.",
        });
        navigate(`/d/${report.slug}`);
      }
    } catch (error) {
      console.error("Error generating report:", error);
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate report",
        variant: "destructive",
      });
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Create New Report"
        description="Generate a custom research report tailored to your needs"
        breadcrumbs={[
          { label: "Reports", href: "/reports" },
          { label: "New Report" },
        ]}
        actions={
          <Button 
            variant="outline" 
            onClick={() => {
              if (isBuilding) {
                const confirmed = window.confirm(
                  "Report generation is in progress. Are you sure you want to leave?"
                );
                if (confirmed) navigate("/reports");
              } else {
                navigate("/reports");
              }
            }}
          >
            Cancel
          </Button>
        }
      >
        <div className="mx-auto max-w-3xl">
          {/* Progress indicator */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-2">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="flex items-center">
                  <div
                    className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
                      i <= step ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {i === 0 ? "★" : i}
                  </div>
                  {i < 3 && (
                    <div
                      className={`h-1 w-20 mx-2 ${i < step ? "bg-primary" : "bg-muted"}`}
                    />
                  )}
                </div>
              ))}
            </div>
            <div className="flex justify-between text-sm text-muted-foreground px-1">
              <span>Type</span>
              <span>Entities</span>
              <span>Context</span>
              <span>Review</span>
            </div>
          </div>

          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 0: Report Type Selection */}
              {step === 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Choose Report Type</CardTitle>
                    <CardDescription>
                      Select the type of report you want to create
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ReportTypeSelector
                      selectedType={reportType}
                      onSelect={(type) => {
                        setReportType(type);
                        setStep(1);
                      }}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Steps 1-3: Type-specific forms */}
              {reportType === "comparison" && step > 0 && (
                <ComparisonReportForm form={form} currentStep={step} />
              )}

              {/* Placeholder for other report types */}
              {reportType && reportType !== "comparison" && step > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Coming Soon</CardTitle>
                    <CardDescription>
                      {reportType.charAt(0).toUpperCase() + reportType.slice(1)} report workflow is under development
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">
                      This report type will have a tailored workflow soon. For now, please use the comparison report type.
                    </p>
                  </CardContent>
                </Card>
              )}

              {/* Navigation buttons */}
              <div className="flex justify-between">
                <Button
                  type="button"
                  variant="outline"
                  onClick={handleBack}
                  disabled={step === 0 || isBuilding}
                >
                  Back
                </Button>

                {step < 3 ? (
                  <Button
                    type="button"
                    onClick={handleNext}
                    disabled={isBuilding || (step === 0 && !reportType)}
                  >
                    Next
                  </Button>
                ) : (
                  <Button type="submit" disabled={isBuilding || !reportType}>
                    {isBuilding ? "Generating..." : "Generate Report"}
                  </Button>
                )}
              </div>

              {/* Generation progress */}
              {isBuilding && (
                <Card className="border-primary">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-primary" />
                      <div>
                        <p className="font-medium">Generating your report...</p>
                        <p className="text-sm text-muted-foreground">
                          This may take up to 60 seconds. Please don't close this page.
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </form>
          </Form>
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
