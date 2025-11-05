import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useToast } from "@/hooks/use-toast";
import { Loader2, RotateCcw, Info } from "lucide-react";
import { ReportProgressModal } from "@/components/ReportProgressModal";
import {
  ReportTypeSelector,
  ComparisonReportForm,
  VendorReportForm,
  TechnologyReportForm,
  PracticeReportForm,
  ReviewStep,
  WizardProgress,
  TemplateSelector,
  comparisonReportSchema,
  vendorReportSchema,
  technologyReportSchema,
  practiceReportSchema,
  type ComparisonReportFormValues,
  type VendorReportFormValues,
  type TechnologyReportFormValues,
  type PracticeReportFormValues,
  type ReportTemplate,
  useUrlPrefillComparison,
  useUrlPrefillVendor,
  useUrlPrefillTechnology,
  useUrlPrefillPractice,
  useFormPersistence,
  useSmartDefaults,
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
  const [reportType, setReportType] = useState<"comparison" | "vendor" | "technology" | "practice" | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [progressStage, setProgressStage] = useState<"validating" | "processing" | "saving" | "complete" | "error" | null>(null);
  const [progressError, setProgressError] = useState<string>();
  const { isAdmin } = useDashboardAuth();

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
      keyQuestions: "",
      additionalContext: "",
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

  // Form persistence
  const comparisonPersistence = useFormPersistence({ 
    storageKey: 'report-wizard-comparison', 
    form: comparisonForm 
  });
  const vendorPersistence = useFormPersistence({ 
    storageKey: 'report-wizard-vendor', 
    form: vendorForm 
  });
  const technologyPersistence = useFormPersistence({ 
    storageKey: 'report-wizard-technology', 
    form: technologyForm 
  });
  const practicePersistence = useFormPersistence({ 
    storageKey: 'report-wizard-practice', 
    form: practiceForm 
  });

  // Smart defaults
  useSmartDefaults({ form: comparisonForm, reportType: reportType === 'comparison' ? reportType : null });
  useSmartDefaults({ form: vendorForm, reportType: reportType === 'vendor' ? reportType : null });
  useSmartDefaults({ form: technologyForm, reportType: reportType === 'technology' ? reportType : null });
  useSmartDefaults({ form: practiceForm, reportType: reportType === 'practice' ? reportType : null });

  // Auto-detect report type from URL
  useEffect(() => {
    const typeParam = searchParams.get("type") as typeof reportType;
    const skipTemplates = searchParams.get("skipTemplates") === "true";
    if (typeParam && ["comparison", "vendor", "technology", "practice"].includes(typeParam)) {
      setReportType(typeParam);
      if (skipTemplates) {
        setStep(1); // Skip directly to form
        setShowTemplates(false);
      } else if (!showTemplates && step === 0) {
        setShowTemplates(true); // Show templates first
      }
    }
  }, [searchParams]);

  // Template selection handler
  const handleTemplateSelect = (template: ReportTemplate) => {
    if (reportType) {
      // Apply template values to the appropriate form
      if (reportType === "comparison") {
        Object.entries(template.values).forEach(([key, value]) => {
          comparisonForm.setValue(key as any, value);
        });
      } else if (reportType === "vendor") {
        Object.entries(template.values).forEach(([key, value]) => {
          vendorForm.setValue(key as any, value);
        });
      } else if (reportType === "technology") {
        Object.entries(template.values).forEach(([key, value]) => {
          technologyForm.setValue(key as any, value);
        });
      } else if (reportType === "practice") {
        Object.entries(template.values).forEach(([key, value]) => {
          practiceForm.setValue(key as any, value);
        });
      }
      
      setShowTemplates(false);
      setStep(1);
      toast({
        title: "Template applied",
        description: `Using "${template.name}" template. You can customize the values.`,
      });
    }
  };

  const handleSkipTemplates = () => {
    setShowTemplates(false);
    setStep(1);
  };

  const handleNext = async () => {
    if (step === 0) {
      if (reportType) {
        setShowTemplates(true);
      }
      return;
    }

    // Validate current step before moving forward
    const isValid = await form?.trigger();
    if (isValid) {
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (showTemplates) {
      setShowTemplates(false);
      setStep(0);
      setReportType(null);
      return;
    }
    if (step === 1) {
      setStep(0);
      setReportType(null);
    } else {
      setStep((prev) => Math.max(0, prev - 1));
    }
  };

  const handleStepClick = (stepNumber: number) => {
    if (stepNumber < step) {
      setStep(stepNumber);
    }
  };

  const handleReset = () => {
    setStep(0);
    setReportType(null);
    setShowTemplates(false);
    comparisonForm.reset();
    vendorForm.reset();
    technologyForm.reset();
    practiceForm.reset();
    comparisonPersistence.clearSaved();
    vendorPersistence.clearSaved();
    technologyPersistence.clearSaved();
    practicePersistence.clearSaved();
    toast({
      title: "Form reset",
      description: "All form data has been cleared.",
    });
  };

  const onSubmitComparison = async (data: ComparisonReportFormValues) => {
    console.log("📊 [ReportWizard] onSubmitComparison started", data);
    
    const detailLevelMap = {
      concise: "brief",
      balanced: "balanced",
      comprehensive: "comprehensive",
    } as const;

    const subject = `Comparison: ${data.entities.join(" vs ")}`;
    const slug = `comparison-${data.entities.join("-").toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    console.log("📊 [ReportWizard] Comparison report config:", { subject, slug });

    const reportOptions = {
      title: data.reportName,
      slug,
      subject,
      reportType: "comparison",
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
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      customization: {
        layout: data.layout,
        typography: data.typography,
        chartStyle: data.chartStyle,
        components: data.components,
        maxDetailLevel: data.maxDetailLevel,
      },
    };

    console.log("📊 [ReportWizard] Calling buildReport with:", reportOptions);
    const report = await buildReport(reportOptions);
    console.log("📊 [ReportWizard] buildReport returned:", report);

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
      reportType: "vendor",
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
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      customization: {
        layout: data.layout,
        typography: data.typography,
        chartStyle: data.chartStyle,
        components: data.components,
        maxDetailLevel: data.maxDetailLevel,
      },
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
      reportType: "technology",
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
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      customization: {
        layout: data.layout,
        typography: data.typography,
        chartStyle: data.chartStyle,
        components: data.components,
        maxDetailLevel: data.maxDetailLevel,
      },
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
      reportType: "practice",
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
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      customization: {
        layout: data.layout,
        typography: data.typography,
        chartStyle: data.chartStyle,
        components: data.components,
        maxDetailLevel: data.maxDetailLevel,
      },
    });

    return report;
  };

  const onSubmit = async (data: any) => {
    console.log("📋 [ReportWizard] onSubmit called", { reportType, data });
    
    try {
      // Validation check
      setProgressStage("validating");
      setProgressError(undefined);
      
      if (!reportType) {
        console.error("❌ [ReportWizard] No report type selected");
        setProgressStage("error");
        setProgressError("Please select a report type before submitting");
        
        setTimeout(() => setProgressStage(null), 3000);
        return;
      }

      console.log("✅ [ReportWizard] Validation passed, starting report generation...");
      
      // Processing stage
      setProgressStage("processing");

      let report;
      if (reportType === "comparison") {
        console.log("🔄 [ReportWizard] Processing comparison report...");
        report = await onSubmitComparison(data);
        comparisonPersistence.clearSaved();
      } else if (reportType === "vendor") {
        console.log("🔄 [ReportWizard] Processing vendor report...");
        report = await onSubmitVendor(data);
        vendorPersistence.clearSaved();
      } else if (reportType === "technology") {
        console.log("🔄 [ReportWizard] Processing technology report...");
        report = await onSubmitTechnology(data);
        technologyPersistence.clearSaved();
      } else if (reportType === "practice") {
        console.log("🔄 [ReportWizard] Processing practice report...");
        report = await onSubmitPractice(data);
        practicePersistence.clearSaved();
      }

      if (report) {
        console.log("✅ [ReportWizard] Report generated successfully:", report);
        
        // Saving stage
        setProgressStage("saving");
        
        // Simulate saving delay
        await new Promise(resolve => setTimeout(resolve, 500));
        
        // Complete stage
        setProgressStage("complete");
        
        toast({
          title: "Report generated!",
          description: `Your ${reportType} report has been created successfully.`,
        });
        
        // Navigate after a brief delay
        setTimeout(() => {
          navigate(`/d/${report.slug}`);
        }, 1000);
      } else {
        console.error("❌ [ReportWizard] No report returned from submission");
        setProgressStage("error");
        setProgressError("Report generation did not return a result");
        
        setTimeout(() => setProgressStage(null), 3000);
      }
    } catch (error) {
      console.error("💥 [ReportWizard] Error generating report:", error);
      console.error("💥 [ReportWizard] Error details:", {
        name: error instanceof Error ? error.name : "Unknown",
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      
      setProgressStage("error");
      setProgressError(error instanceof Error ? error.message : "Failed to generate report. Please try again.");
      
      setTimeout(() => setProgressStage(null), 3000);
    }
  };

  const steps = reportType === "comparison" ? [
    { number: 0, title: "Type", description: "Select report type" },
    { number: 1, title: "Details", description: "Basic information" },
    { number: 2, title: "Context", description: "Requirements & context" },
    { number: 3, title: "Preferences", description: "Basic settings" },
    { number: 4, title: "Advanced", description: "Fonts, layout, charts" },
    { number: 5, title: "Review", description: "Confirm details" },
  ] : isAdmin ? [
    { number: 0, title: "Type", description: "Select report type" },
    { number: 1, title: "Details", description: "Basic information" },
    { number: 2, title: "Context", description: "Requirements & context" },
    { number: 3, title: "Preferences", description: "Report settings" },
    { number: 4, title: "Advanced", description: "Fonts, layout, charts" },
    { number: 5, title: "Review", description: "Confirm details" },
  ] : [
    { number: 0, title: "Type", description: "Select report type" },
    { number: 1, title: "Details", description: "Basic information" },
    { number: 2, title: "Context", description: "Requirements & context" },
    { number: 3, title: "Preferences", description: "Report settings" },
    { number: 4, title: "Review", description: "Confirm details" },
  ];

  // Check if there's saved data for the current report type
  const hasSavedData = reportType && (
    (reportType === 'comparison' && comparisonPersistence.hasSavedData()) ||
    (reportType === 'vendor' && vendorPersistence.hasSavedData()) ||
    (reportType === 'technology' && technologyPersistence.hasSavedData()) ||
    (reportType === 'practice' && practicePersistence.hasSavedData())
  );

  const handleCancelGeneration = () => {
    setProgressStage(null);
    setProgressError(undefined);
    toast({
      title: "Report generation cancelled",
      description: "You can restart the process at any time.",
    });
  };

  return (
    <DashboardLayout>
      <ReportProgressModal 
        open={progressStage !== null} 
        stage={progressStage || "validating"}
        error={progressError}
        onCancel={handleCancelGeneration}
      />
      
      <DashboardPage
        title="Create New Report"
        description="Generate a custom research report tailored to your needs"
        breadcrumbs={[
          { label: "Reports", href: "/reports" },
          { label: "New Report" },
        ]}
        actions={
          <div className="flex gap-2">
            {reportType && step > 0 && (
              <Button variant="ghost" size="sm" onClick={handleReset}>
                <RotateCcw className="h-4 w-4 mr-2" />
                Reset
              </Button>
            )}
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
          </div>
        }
      >
        <div className="mx-auto max-w-4xl">
          {/* Saved data notification */}
          {hasSavedData && step > 0 && !showTemplates && (
            <Alert className="mb-6">
              <Info className="h-4 w-4" />
              <AlertDescription>
                Your progress is automatically saved. You can close this page and resume later.
              </AlertDescription>
            </Alert>
          )}

          {/* Progress indicator */}
          {reportType && !showTemplates && (
            <div className="mb-8">
              <WizardProgress 
                steps={steps} 
                currentStep={step} 
                onStepClick={handleStepClick}
                reportType={reportType}
              />
            </div>
          )}

          <Form {...(form as any)}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-6">
              {/* Step 0: Report Type Selection */}
              {step === 0 && !showTemplates && (
                <Card>
                  <CardHeader>
                    <CardTitle>Choose Report Type</CardTitle>
                    <CardDescription>
                      Select the type of report you want to create
                    </CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ReportTypeSelector
                      selectedType={reportType || undefined}
                      onSelect={(type) => {
                        setReportType(type as "comparison" | "vendor" | "technology" | "practice");
                        setShowTemplates(true);
                      }}
                    />
                  </CardContent>
                </Card>
              )}

              {/* Template Selection */}
              {showTemplates && reportType && (
                <TemplateSelector
                  reportType={reportType}
                  onSelectTemplate={handleTemplateSelect}
                  onSkip={handleSkipTemplates}
                />
              )}

              {/* Steps 1-4: Type-specific forms */}
              {!showTemplates && reportType === "comparison" && step > 0 && step < 5 && (
                <ComparisonReportForm form={comparisonForm as any} currentStep={step} />
              )}

              {!showTemplates && reportType === "vendor" && step > 0 && step <= (isAdmin ? 4 : 3) && (
                <VendorReportForm form={vendorForm as any} currentStep={step} />
              )}

              {!showTemplates && reportType === "technology" && step > 0 && step <= (isAdmin ? 4 : 3) && (
                <TechnologyReportForm form={technologyForm as any} currentStep={step} />
              )}

              {!showTemplates && reportType === "practice" && step > 0 && step <= (isAdmin ? 4 : 3) && (
                <PracticeReportForm form={practiceForm as any} currentStep={step} />
              )}

              {/* Review Step */}
              {!showTemplates && reportType && (
                (reportType === "comparison" && step === 5) ||
                (reportType !== "comparison" && step === (isAdmin ? 5 : 4))
              ) && (
                <ReviewStep
                  reportType={reportType}
                  formValues={form.getValues()}
                  onEdit={(stepNumber) => setStep(stepNumber)}
                />
              )}

              {/* Debug state - remove after testing */}
              {!showTemplates && reportType && (
                <div className="text-xs text-muted-foreground mb-2 p-2 bg-muted rounded">
                  Debug: step={step}, reportType={reportType}, showTemplates={String(showTemplates)}
                </div>
              )}

              {/* Navigation buttons */}
              {!showTemplates && reportType && step > 0 && (
                <div className="flex justify-between">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleBack}
                    disabled={step === 0 || isBuilding}
                  >
                    Back
                  </Button>

                  {/* Show Next or Generate button based on step */}
                  {((reportType === "comparison" && step < 5) || (reportType !== "comparison" && step < (isAdmin ? 5 : 4))) ? (
                    <Button
                      type="button"
                      onClick={handleNext}
                      disabled={isBuilding}
                    >
                      Next
                    </Button>
                  ) : (
                    <Button type="submit" disabled={isBuilding}>
                      {isBuilding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      {isBuilding ? "Generating..." : "Generate Report"}
                    </Button>
                  )}
                </div>
              )}

              {/* Generation progress */}
              {isBuilding && (
                <Card className="border-primary">
                  <CardContent className="pt-6">
                    <div className="flex items-center gap-3">
                      <Loader2 className="h-5 w-5 animate-spin text-primary" />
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
