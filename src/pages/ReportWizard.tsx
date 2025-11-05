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
  VendorReportForm,
  TechnologyReportForm,
  PracticeReportForm,
  comparisonReportSchema,
  vendorReportSchema,
  technologyReportSchema,
  practiceReportSchema,
  type ComparisonReportFormValues,
  type VendorReportFormValues,
  type TechnologyReportFormValues,
  type PracticeReportFormValues,
  useUrlPrefillComparison,
  useUrlPrefillVendor,
  useUrlPrefillTechnology,
  useUrlPrefillPractice,
  TECHNOLOGY_CATEGORIES,
  PRACTICE_AREAS,
  MATURITY_LEVELS,
} from "@/features/report-wizard";

export default function ReportWizard() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { buildReport, isBuilding } = useReportBuilder();
  const [step, setStep] = useState(0);
  const [reportType, setReportType] = useState<string>();

  const comparisonForm = useForm<ComparisonReportFormValues>({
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

  const vendorForm = useForm<VendorReportFormValues>({
    resolver: zodResolver(vendorReportSchema),
    defaultValues: {
      reportName: "",
      vendorName: "",
      evaluationPurpose: "new_purchase",
      focusAreas: [],
      currentAlternatives: [],
      audience: "technical",
      tone: "professional",
      language: "English",
      detailLevel: "balanced",
      timeframe: "90",
      isConfidential: false,
    },
  });

  const technologyForm = useForm<TechnologyReportFormValues>({
    resolver: zodResolver(technologyReportSchema),
    defaultValues: {
      reportName: "",
      technologyName: "",
      category: "",
      deploymentModel: "saas",
      integrationRequirements: [],
      complianceRequirements: [],
      technicalStack: [],
      hasMigration: false,
      audience: "technical",
      tone: "professional",
      language: "English",
      detailLevel: "balanced",
      timeframe: "90",
      isConfidential: false,
    },
  });

  const practiceForm = useForm<PracticeReportFormValues>({
    resolver: zodResolver(practiceReportSchema),
    defaultValues: {
      reportName: "",
      practiceArea: "",
      maturityLevel: "developing",
      organizationSize: "mid_market",
      primaryChallenges: [],
      implementationTimeline: "short_term",
      successMetrics: [],
      audience: "technical",
      tone: "professional",
      language: "English",
      detailLevel: "balanced",
      timeframe: "90",
      isConfidential: false,
    },
  });

  const form = 
    reportType === "vendor" ? vendorForm :
    reportType === "technology" ? technologyForm :
    reportType === "practice" ? practiceForm :
    comparisonForm;

  // Pre-fill from URL
  useUrlPrefillComparison(comparisonForm);
  useUrlPrefillVendor(vendorForm);
  useUrlPrefillTechnology(technologyForm);
  useUrlPrefillPractice(practiceForm);

  // Auto-detect report type from URL
  useEffect(() => {
    const typeParam = searchParams.get("type");
    if (typeParam && !reportType) {
      setReportType(typeParam);
      setStep(1);
    }
  }, [searchParams, reportType]);

  const handleNext = async () => {
    let isValid = true;

    if (reportType === "comparison") {
      if (step === 1) {
        isValid = await comparisonForm.trigger(["reportName", "entities", "dimensions"]);
      }
    } else if (reportType === "vendor") {
      if (step === 1) {
        isValid = await vendorForm.trigger(["reportName", "vendorName", "evaluationPurpose", "focusAreas"]);
      }
    } else if (reportType === "technology") {
      if (step === 1) {
        isValid = await technologyForm.trigger(["reportName", "technologyName", "category", "deploymentModel"]);
      }
    } else if (reportType === "practice") {
      if (step === 1) {
        isValid = await practiceForm.trigger(["reportName", "practiceArea", "maturityLevel", "organizationSize", "primaryChallenges", "implementationTimeline"]);
      }
    }

    if (isValid) {
      setStep(step + 1);
    }
  };

  const handleBack = () => {
    setStep(step - 1);
  };

  const onSubmitComparison = async (data: ComparisonReportFormValues) => {
    const detailLevelMap = {
      concise: "brief",
      balanced: "balanced",
      comprehensive: "comprehensive",
    } as const;

    const subject = `Comparison: ${data.entities.join(" vs ")}`;
    const slug = `comparison-${data.entities.join("-").toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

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

    return report;
  };

  const onSubmitVendor = async (data: VendorReportFormValues) => {
    const detailLevelMap = {
      concise: "brief",
      balanced: "balanced",
      comprehensive: "comprehensive",
    } as const;

    const purposeLabels = {
      new_purchase: "New Purchase",
      renewal: "Renewal Decision",
      competitive_intelligence: "Competitive Intelligence",
      due_diligence: "Due Diligence",
    };

    const subject = `Vendor Evaluation: ${data.vendorName}`;
    const slug = `vendor-${data.vendorName.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    const report = await buildReport({
      title: data.reportName,
      slug,
      subject,
      brief: {
        entity: data.vendorName,
        objective: `Evaluate ${data.vendorName} for ${purposeLabels[data.evaluationPurpose]}`,
        audience: data.audience,
        timeframe: data.timeframe,
        tone: data.tone,
        language: data.language,
        comparisonTargets: data.currentAlternatives || [],
        keyQuestions: data.keyQuestions || "",
        additionalContext: `
Focus Areas: ${data.focusAreas.join(", ")}
${data.dealStage ? `Deal Stage: ${data.dealStage}` : ""}
${data.contractValueMin || data.contractValueMax ? `Contract Value: $${data.contractValueMin || 0} - $${data.contractValueMax || "TBD"}` : ""}
${data.additionalContext || ""}
        `.trim(),
        technicalityLevel: 50,
      },
      detailLevel: detailLevelMap[data.detailLevel],
      isConfidential: data.isConfidential,
    });

    return report;
  };

  const onSubmitTechnology = async (data: TechnologyReportFormValues) => {
    const detailLevelMap = {
      concise: "brief",
      balanced: "balanced",
      comprehensive: "comprehensive",
    } as const;

    const deploymentLabels = {
      saas: "SaaS",
      on_premise: "On-Premise",
      hybrid: "Hybrid",
      open_source: "Open Source",
    };

    const subject = `Technology Evaluation: ${data.technologyName}`;
    const slug = `technology-${data.technologyName.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    const categoryLabel = TECHNOLOGY_CATEGORIES.find((c) => c.value === data.category)?.label || data.category;

    const report = await buildReport({
      title: data.reportName,
      slug,
      subject,
      brief: {
        entity: data.technologyName,
        objective: `Evaluate ${data.technologyName} as a ${categoryLabel} solution`,
        audience: data.audience,
        timeframe: data.timeframe,
        tone: data.tone,
        language: data.language,
        comparisonTargets: [],
        keyQuestions: data.keyQuestions || "",
        additionalContext: `
Deployment Model: ${deploymentLabels[data.deploymentModel]}
Category: ${categoryLabel}
${data.integrationRequirements?.length ? `Required Integrations: ${data.integrationRequirements.join(", ")}` : ""}
${data.complianceRequirements?.length ? `Compliance: ${data.complianceRequirements.join(", ").toUpperCase()}` : ""}
${data.technicalStack?.length ? `Current Stack: ${data.technicalStack.join(", ")}` : ""}
${data.hasMigration ? `Migration from: ${data.currentSolution || "Legacy system"}` : ""}
${data.hasMigration && data.dataVolume ? `Data Volume: ${data.dataVolume}` : ""}
${data.hasMigration && data.migrationTimeline ? `Migration Timeline: ${data.migrationTimeline}` : ""}
${data.customIntegrations || ""}
${data.additionalContext || ""}
        `.trim(),
        technicalityLevel: 50,
      },
      detailLevel: detailLevelMap[data.detailLevel],
      isConfidential: data.isConfidential,
    });

    return report;
  };

  const onSubmitPractice = async (data: PracticeReportFormValues) => {
    const detailLevelMap = {
      concise: "brief",
      balanced: "balanced",
      comprehensive: "comprehensive",
    } as const;

    const practiceLabel = PRACTICE_AREAS.find((p) => p.value === data.practiceArea)?.label || data.practiceArea;
    const maturityLabel = MATURITY_LEVELS.find((m) => m.value === data.maturityLevel)?.label || data.maturityLevel;

    const subject = `${practiceLabel} Implementation Guide`;
    const slug = `practice-${data.practiceArea.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    const report = await buildReport({
      title: data.reportName,
      slug,
      subject,
      brief: {
        entity: practiceLabel,
        objective: `Guide for implementing ${practiceLabel} practices`,
        audience: data.audience,
        timeframe: data.timeframe,
        tone: data.tone,
        language: data.language,
        comparisonTargets: [],
        keyQuestions: data.keyQuestions || "",
        additionalContext: `
Current Maturity: ${maturityLabel}
Organization Size: ${data.organizationSize}
Primary Challenges: ${data.primaryChallenges.join(", ")}
Implementation Timeline: ${data.implementationTimeline}
${data.successMetrics?.length ? `Success Metrics: ${data.successMetrics.join(", ")}` : ""}
${data.customMetrics ? `Custom Metrics: ${data.customMetrics}` : ""}
${data.industry ? `Industry: ${data.industry}` : ""}
${data.teamSize ? `Team Size: ${data.teamSize}` : ""}
${data.additionalContext || ""}
        `.trim(),
        technicalityLevel: 50,
      },
      detailLevel: detailLevelMap[data.detailLevel],
      isConfidential: data.isConfidential,
    });

    return report;
  };

  const onSubmit = async (data: any) => {
    try {
      let report;
      if (reportType === "comparison") {
        report = await onSubmitComparison(data);
      } else if (reportType === "vendor") {
        report = await onSubmitVendor(data);
      } else if (reportType === "technology") {
        report = await onSubmitTechnology(data);
      } else if (reportType === "practice") {
        report = await onSubmitPractice(data);
      }

      if (report) {
        toast({
          title: "Report generated!",
          description: `Your ${reportType} report has been created successfully.`,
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

          <Form {...(form as any)}>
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
                <ComparisonReportForm form={comparisonForm as any} currentStep={step} />
              )}

              {reportType === "vendor" && step > 0 && (
                <VendorReportForm form={vendorForm as any} currentStep={step} />
              )}

              {reportType === "technology" && step > 0 && (
                <TechnologyReportForm form={technologyForm as any} currentStep={step} />
              )}

              {reportType === "practice" && step > 0 && (
                <PracticeReportForm form={practiceForm as any} currentStep={step} />
              )}

              {/* Placeholder for other report types */}
              {reportType && !["comparison", "vendor", "technology", "practice"].includes(reportType) && step > 0 && (
                <Card>
                  <CardHeader>
                    <CardTitle>Coming Soon</CardTitle>
                    <CardDescription>
                      {reportType.charAt(0).toUpperCase() + reportType.slice(1)} report workflow is under development
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">
                      This report type will have a tailored workflow soon. Please try one of the available types.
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
