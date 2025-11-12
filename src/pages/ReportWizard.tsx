import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { getSupabaseClient } from "@/lib/supabase-safe";
import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { DynamicWizardForm, MultiStepWizardForm } from "@/features/custom-wizards";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form } from "@/components/ui/form";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useToast } from "@/hooks/use-toast";
import { Loader2, RotateCcw, Info } from "lucide-react";
import { ReportProgressModal } from "@/components/ReportProgressModal";
import { WizardProgressIndicator } from "@/components/report-studio/WizardProgressIndicator";
import { type ReportTemplate } from "@/features/report-wizard/templates";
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
import { AgileWizardForm } from "@/features/report-wizard/forms/AgileWizardForm";
import type { PracticeEnhancementConfig } from "@/features/report-wizard/practicePromptEnhancer";
import { IMPLEMENTATION_TIMELINES } from "@/features/report-wizard/schemas/practice.schema";

function ReportWizardContent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { buildReport, isBuilding } = useReportBuilder();
  const [step, setStep] = useState(0);
  const [reportType, setReportType] = useState<"comparison" | "vendor" | "technology" | "practice" | null>(null);
  const [showTemplates, setShowTemplates] = useState(false);
  const [progressStage, setProgressStage] = useState<"validating" | "working" | "combining" | "saving" | "complete" | "error" | null>(null);
  const [progressError, setProgressError] = useState<string>();
  const [requestId, setRequestId] = useState<string>();
  const [debugPayload, setDebugPayload] = useState<unknown>();
  const { isAdmin } = useDashboardAuth();
  
  // Custom wizard support
  const [customWizard, setCustomWizard] = useState<any>(null);
  const [isLoadingWizard, setIsLoadingWizard] = useState(false);

  console.log("[ReportWizard] Mounted", {
    step,
    reportType,
    isAdmin,
    searchParams: Object.fromEntries(searchParams.entries())
  });

  const comparisonForm = useForm<ComparisonReportFormValues>({
    resolver: zodResolver(comparisonReportSchema),
    defaultValues: {
      reportName: "",
      entities: [],
      dimensions: [],
      tone: 50,
      language: "English",
      theme: "default",
      timeframe: "90",
      keyQuestions: "",
      additionalContext: "",
      isConfidential: false,
      maximumDetail: false,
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
      tone: 50,
      language: "English",
      timeframe: "90",
      isConfidential: false,
      maximumDetail: false,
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
      tone: 50,
      language: "English",
      theme: "default",
      timeframe: "90",
      isConfidential: false,
      maximumDetail: false,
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
      tone: 50,
      language: "English",
      theme: "default",
      timeframe: "90",
      isConfidential: false,
      maximumDetail: false,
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

  // Sync progressStage with isBuilding to prevent stuck modal
  useEffect(() => {
    if (!isBuilding && progressStage !== null && progressStage !== 'complete' && progressStage !== 'error') {
      console.log('[ReportWizard] isBuilding=false but modal is open, resetting progressStage');
      setProgressStage(null);
      setProgressError(undefined);
    }
  }, [isBuilding, progressStage]);

  // Clear bad form cache and enforce max 20 sections limit on mount - run only once
  useEffect(() => {
    const clearBadCache = () => {
      const keys = Object.keys(localStorage);
      let cleared = false;
      
      for (const key of keys) {
        if (key.includes('report-wizard-')) {
          try {
            const data = JSON.parse(localStorage.getItem(key) || '{}');
            const sections = data?.values?.includedSections;
            
            // Clear if sections exceed limit or data is corrupted
            if (Array.isArray(sections) && sections.length > 20) {
              console.log(`[ReportWizard] Clearing bad cache for ${key}: ${sections.length} sections (max 20)`);
              localStorage.removeItem(key);
              cleared = true;
            }
          } catch (e) {
            console.error('[ReportWizard] Error checking cache:', e);
            localStorage.removeItem(key);
            cleared = true;
          }
        }
      }
      
      if (cleared) {
        toast({
          title: "Form cache cleared",
          description: "Previous form data exceeded limits and was reset.",
        });
      }
    };
    
    clearBadCache();
    
    // Also trim current form if needed
    const sections = comparisonForm.getValues("includedSections");
    if (Array.isArray(sections) && sections.length > 20) {
      console.log(`[ReportWizard] Trimming sections from ${sections.length} to 20`);
      comparisonForm.setValue("includedSections", sections.slice(0, 20));
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount

  // Auto-detect report type from URL - only run once on mount
  useEffect(() => {
    const typeParam = searchParams.get("type") as typeof reportType;
    const wizardId = searchParams.get("wizardId");
    const wizardSlug = searchParams.get("wizardSlug");
    
    // Handle custom wizard by ID or slug
    if (wizardId || wizardSlug) {
      setIsLoadingWizard(true);
      console.log('[ReportWizard] Loading wizard via URL param:', { wizardId, wizardSlug });
      
      const queryBuilder = wizardId
        ? supabase.from("custom_wizards").select("*").eq("is_active", true).eq("is_published", true).eq("id", wizardId)
        : supabase.from("custom_wizards").select("*").eq("is_active", true).eq("is_published", true).eq("slug", wizardSlug);
      
      queryBuilder.maybeSingle().then(({ data, error }) => {
        console.log('[ReportWizard] Wizard query result:', { data, error, queriedSlug: wizardSlug, queriedId: wizardId });
        if (error) {
          console.error("[ReportWizard] Database error loading wizard:", error);
          toast({
            title: "Error",
            description: `Failed to load wizard: ${error.message}`,
            variant: "destructive",
          });
          navigate("/reports/new");
        } else if (!data) {
          console.error(`[ReportWizard] No wizard found with slug/id:`, { wizardSlug, wizardId });
          toast({
            title: "Wizard not found",
            description: `Could not find wizard: ${wizardSlug || wizardId}`,
            variant: "destructive",
          });
          navigate("/reports/new");
        } else {
          console.log('[ReportWizard] Successfully loaded wizard:', data.name);
          setCustomWizard(data);
          setStep(1); // Skip type selection
        }
        setIsLoadingWizard(false);
      });
    } else if (typeParam && ["comparison", "vendor", "technology", "practice"].includes(typeParam)) {
      console.log('[ReportWizard] Auto-selecting report type:', typeParam);
      // Load the corresponding wizard for this type
      const wizardMapping: Record<string, string | null> = {
        comparison: null, // Use legacy form
        vendor: "vendor-assessment-comprehensive",
        technology: "technology-evaluation",
        practice: "practice-assessment",
      };
      
      const targetSlug = wizardMapping[typeParam];
      if (targetSlug) {
        setIsLoadingWizard(true);
        console.log(`[ReportWizard] Loading wizard with slug: ${targetSlug}`);
        
        supabase
          .from("custom_wizards")
          .select("*")
          .eq("is_active", true)
          .eq("is_published", true)
          .eq("slug", targetSlug)
          .maybeSingle()
          .then(({ data, error }) => {
            console.log(`[ReportWizard] Query result for ${targetSlug}:`, { data, error, hasData: !!data });
            if (error || !data) {
              console.error(`No wizard found for ${typeParam}, falling back to legacy form`);
              // Fallback to legacy behavior
              setReportType(typeParam);
              const comprehensiveTemplate: ReportTemplate = {
                id: "comprehensive",
                name: "Comprehensive Report",
                description: "Detailed analysis with extensive charts and research",
                tone: 50,
                theme: "default",
              };
              handleTemplateSelect(comprehensiveTemplate);
            } else {
              console.log(`[ReportWizard] Loaded wizard for ${typeParam}:`, data.name);
              setCustomWizard(data);
              setStep(1); // Skip type selection
            }
            setIsLoadingWizard(false);
          });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run once on mount, URL params are already loaded

  const handleTemplateSelect = (template: ReportTemplate) => {
    // Apply template settings to the form
    if (reportType === "comparison") {
      comparisonForm.setValue("tone", template.tone || 50);
      comparisonForm.setValue("theme", template.theme as "default" | "professional" | "vibrant");
    } else if (reportType === "vendor") {
      vendorForm.setValue("tone", template.tone || 50);
    } else if (reportType === "technology") {
      technologyForm.setValue("tone", template.tone || 50);
      technologyForm.setValue("theme", template.theme as "default" | "professional" | "vibrant");
    } else if (reportType === "practice") {
      practiceForm.setValue("tone", template.tone || 50);
      technologyForm.setValue("theme", template.theme as "default" | "professional" | "vibrant");
    }
    setShowTemplates(false);
    setStep(1);
  };

  const handleNext = async () => {
    // Skip validation at step 0 (template selection)
    if (step === 0 && showTemplates) {
      setStep((prev) => prev + 1);
      return;
    }
    
    // Validate only the fields relevant to the current step
    let fieldsToValidate: string[] = [];
    
    if (reportType === "comparison") {
      if (step === 1) {
        fieldsToValidate = ["reportName", "entities", "dimensions"];
      } else if (step === 2) {
        fieldsToValidate = ["industry", "teamSize", "budgetMin", "budgetMax", "keyQuestions", "additionalContext"];
      }
    } else if (reportType === "vendor") {
      if (step === 1) {
        fieldsToValidate = ["reportName", "vendorName", "evaluationPurpose", "focusAreas"];
      } else if (step === 2) {
        fieldsToValidate = ["currentAlternatives", "dealStage", "contractValueMin", "contractValueMax", "keyQuestions", "additionalContext"];
      }
    } else if (reportType === "technology") {
      if (step === 1) {
        fieldsToValidate = ["reportName", "technologyName", "category", "deploymentModel"];
      } else if (step === 2) {
        fieldsToValidate = ["integrationRequirements", "complianceRequirements", "technicalStack", "keyQuestions", "additionalContext"];
      }
    } else if (reportType === "practice") {
      if (step === 1) {
        fieldsToValidate = ["reportName", "practiceArea", "maturityLevel", "organizationSize"];
      } else if (step === 2) {
        fieldsToValidate = ["primaryChallenges", "implementationTimeline", "successMetrics", "keyQuestions", "additionalContext"];
      }
    }
    
    // Validate only the relevant fields for this step
    const isValid = fieldsToValidate.length > 0 
      ? await form?.trigger(fieldsToValidate as any)
      : true;
      
    if (isValid) {
      setStep((prev) => prev + 1);
    }
  };

  const handleBack = () => {
    if (step === 1 && !showTemplates) {
      setShowTemplates(true);
      setStep(0);
    } else if (step === 0 && showTemplates) {
      setShowTemplates(false);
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

    // DEFENSIVE CHECK: Verify reportType matches (warning only)
    if (reportType !== "comparison") {
      console.warn(`[ReportWizard] WARNING: reportType mismatch! Expected 'comparison', got '${reportType}'`);
    }

    const subject = `Comparison: ${data.entities.join(" vs ")}`;
    const slug = `comparison-${data.entities.join("-").toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    console.log("📊 [ReportWizard] Comparison report validation:", {
      reportType: "comparison",
      entities: data.entities,
      slug,
      subject,
    });

    // Fetch comparison-specific control frame template
    let controlFrameId: string | undefined;
    try {
      const supabase = getSupabaseClient();
      if (supabase) {
        const { data: template, error } = await supabase
          .from("control_frame_templates")
          .select("id")
          .eq("is_active", true)
          .ilike("name", "%comparison%")
          .order("updated_at", { ascending: false })
          .limit(1)
          .maybeSingle();

        if (error) {
          console.error("Failed to fetch comparison control frame:", error);
        } else if (template) {
          controlFrameId = template.id;
          console.log(`📋 [ReportWizard] Using comparison control frame: ${controlFrameId}`);
        }
      }
    } catch (err) {
      console.error("Error fetching comparison control frame:", err);
    }

    const reportOptions = {
      title: data.reportName,
      slug,
      subject,
      reportType: "comparison",
      brief: {
        entity: data.entities.join(", "),
        objective: `Compare ${data.entities.join(", ")} across ${data.dimensions.join(", ")}`,
        timeframe: data.timeframe,
        tone: data.tone,
        language: data.language,
        comparisonTargets: data.entities,
        keyQuestions: data.keyQuestions || "",
        additionalContext: data.additionalContext || "",
        technicalityLevel: data.tone || 50,
      },
      theme: data.theme,
      isConfidential: data.isConfidential,
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      controlFrameId: controlFrameId,
      maximumDetail: data.maximumDetail,
      onProgressUpdate: (stage: 'validating' | 'working' | 'combining' | 'saving') => {
        console.log(`[ReportWizard] Progress: ${stage}`);
        setProgressStage(stage);
      },
      onError: (error: Error, details?: { requestId?: string; payload?: unknown; response?: unknown }) => {
        console.error('[ReportWizard] Build error:', error, details);
        setProgressStage("error");
        setProgressError(error.message);
      },
    };

    console.log("📊 [ReportWizard] Calling buildReport with:", reportOptions);
    const report = await buildReport(reportOptions);
    console.log("📊 [ReportWizard] buildReport returned:", report);

    return report;
  };

  const onSubmitVendor = async (data: VendorReportFormValues) => {
    // DEFENSIVE CHECK: Verify reportType matches (warning only)
    if (reportType !== "vendor") {
      console.warn(`[ReportWizard] WARNING: reportType mismatch! Expected 'vendor', got '${reportType}'`);
    }

    const purposeLabels = {
      new_purchase: "New Purchase",
      renewal: "Renewal Decision",
      competitive_intelligence: "Competitive Intelligence",
      due_diligence: "Due Diligence",
    };

    const subject = `Vendor Evaluation: ${data.vendorName}`;
    const slug = `vendor-${data.vendorName.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    console.log("📊 [ReportWizard] Vendor report validation:", {
      reportType: "vendor",
      vendorName: data.vendorName,
      slug,
      subject,
    });

    const report = await buildReport({
      title: data.reportName,
      slug,
      subject,
      reportType: "vendor",
      brief: {
        entity: data.vendorName,
        objective: `Evaluate ${data.vendorName} for ${purposeLabels[data.evaluationPurpose]}`,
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
        technicalityLevel: data.tone || 50,
      },
      theme: data.theme,
      isConfidential: data.isConfidential,
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      onProgressUpdate: (stage) => {
        console.log(`[ReportWizard] Progress: ${stage}`);
        setProgressStage(stage);
      },
      onError: (error, details) => {
        console.error('[ReportWizard] Build error:', error, details);
        setRequestId(details?.requestId);
        setDebugPayload(details);
        setProgressStage("error");
        setProgressError(error.message);
      },
    });

    return report;
  };

  const onSubmitTechnology = async (data: TechnologyReportFormValues) => {
    // DEFENSIVE CHECK: Verify reportType matches (warning only)
    if (reportType !== "technology") {
      console.warn(`[ReportWizard] WARNING: reportType mismatch! Expected 'technology', got '${reportType}'`);
    }

    const deploymentLabels = {
      saas: "SaaS",
      on_premise: "On-Premise",
      hybrid: "Hybrid",
      open_source: "Open Source",
    };

    const subject = `Technology Evaluation: ${data.technologyName}`;
    const slug = `technology-${data.technologyName.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    console.log("📊 [ReportWizard] Technology report validation:", {
      reportType: "technology",
      technologyName: data.technologyName,
      slug,
      subject,
    });

    const categoryLabel = TECHNOLOGY_CATEGORIES.find((c) => c.value === data.category)?.label || data.category;

    const report = await buildReport({
      title: data.reportName,
      slug,
      subject,
      reportType: "technology",
      brief: {
        entity: data.technologyName,
        objective: `Evaluate ${data.technologyName} as a ${categoryLabel} solution`,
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
        technicalityLevel: data.tone || 50,
      },
      theme: data.theme,
      isConfidential: data.isConfidential,
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      onProgressUpdate: (stage) => {
        console.log(`[ReportWizard] Progress: ${stage}`);
        setProgressStage(stage);
      },
      onError: (error, details) => {
        console.error('[ReportWizard] Build error:', error, details);
        setRequestId(details?.requestId);
        setDebugPayload(details);
        setProgressStage("error");
        setProgressError(error.message);
      },
    });

    return report;
  };

  const onSubmitPractice = async (data: PracticeReportFormValues) => {
    // DEFENSIVE CHECK: Verify reportType matches (warning only)
    if (reportType !== "practice") {
      console.warn(`[ReportWizard] WARNING: reportType mismatch! Expected 'practice', got '${reportType}'`);
    }

    const practiceLabel = PRACTICE_AREAS.find((p) => p.value === data.practiceArea)?.label || data.practiceArea;
    const maturityLabel = MATURITY_LEVELS.find((m) => m.value === data.maturityLevel)?.label || data.maturityLevel;
    const timelineLabel = IMPLEMENTATION_TIMELINES.find((t) => t.value === data.implementationTimeline)?.label || data.implementationTimeline;

    const subject = `${practiceLabel} Implementation Guide`;
    const slug = `practice-${data.practiceArea.toLowerCase().replace(/[^a-z0-9-]/g, "-")}-${Date.now()}`;

    console.log("📊 [ReportWizard] Practice report validation:", {
      reportType: "practice",
      practiceArea: data.practiceArea,
      slug,
      subject,
    });

    // === BUILD PRACTICE ENHANCEMENT CONFIG ===
    const practiceEnhancement: PracticeEnhancementConfig = {
      practiceArea: practiceLabel,
      maturityLevel: maturityLabel,
      organizationSize: data.organizationSize,
      challenges: data.primaryChallenges,
      timeline: timelineLabel,
      additionalContext: [
        data.keyQuestions ? `Key Questions: ${data.keyQuestions}` : '',
        data.successMetrics?.length ? `Success Metrics: ${data.successMetrics.join(", ")}` : '',
        data.customMetrics ? `Custom Metrics: ${data.customMetrics}` : '',
        data.industry ? `Industry: ${data.industry}` : '',
        data.teamSize ? `Team Size: ${data.teamSize}` : '',
        data.additionalContext || ''
      ].filter(Boolean).join('\n')
    };

    // === BUILD AGILE ROLLOUT CONFIG (if applicable) ===
    const agileRolloutConfig = data.practiceArea === "agile" && data.projectName ? {
      projectName: data.projectName,
      objective: data.projectObjective || '',
      scopeIn: data.scopeIn || [],
      scopeOut: data.scopeOut || [],
      startDate: data.targetStartDate || new Date().toISOString().split('T')[0],
      endDate: data.targetEndDate || '',
      teamRoles: data.stakeholders || [],
      priorityFeatures: data.priorityFeatures || [],
      nonfunctionalRequirements: data.nonfunctionalRequirements || [],
      deploymentModel: data.deploymentModel || 'saas',
      budgetGbp: data.budgetGbp || 25000,
      riskTolerance: data.riskTolerance || 'medium',
      seedUrls: data.seedUrls || [],
      depthLevel: (data.tone && data.tone < 33 ? 'brief' : data.tone > 66 ? 'comprehensive' : 'balanced') as "brief" | "balanced" | "comprehensive"
    } : undefined;

    const report = await buildReport({
      title: data.reportName,
      slug,
      subject,
      reportType: "practice",
      practiceEnhancement,
      agileRolloutConfig,
      brief: {
        entity: practiceLabel,
        objective: `Guide for implementing ${practiceLabel} practices`,
        timeframe: data.timeframe,
        tone: data.tone,
        language: data.language,
        comparisonTargets: [],
        keyQuestions: data.keyQuestions || "",
        additionalContext: `
Current Maturity: ${maturityLabel}
Organization Size: ${data.organizationSize}
Primary Challenges: ${data.primaryChallenges.join(", ")}
Implementation Timeline: ${timelineLabel}
${data.successMetrics?.length ? `Success Metrics: ${data.successMetrics.join(", ")}` : ""}
${data.customMetrics ? `Custom Metrics: ${data.customMetrics}` : ""}
${data.industry ? `Industry: ${data.industry}` : ""}
${data.teamSize ? `Team Size: ${data.teamSize}` : ""}
${data.additionalContext || ""}
        `.trim(),
        technicalityLevel: data.tone || 50,
      },
      theme: data.theme,
      isConfidential: data.isConfidential,
      themeMode: data.themeMode,
      includedSections: data.includedSections,
      onProgressUpdate: (stage) => {
        console.log(`[ReportWizard] Progress: ${stage}`);
        setProgressStage(stage);
      },
      onError: (error, details) => {
        console.error('[ReportWizard] Build error:', error, details);
        setRequestId(details?.requestId);
        setDebugPayload(details);
        setProgressStage("error");
        setProgressError(error.message);
      },
    });

    return report;
  };

  const onSubmit = async (data: any) => {
    const reqId = `wiz_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    setRequestId(reqId);
    
    console.log(`📋 [ReportWizard:${reqId}] onSubmit called`, { reportType, data });
    
    try {
      // Validation check
      setProgressStage("validating");
      setProgressError(undefined);
      
      if (!reportType) {
        console.error(`❌ [ReportWizard:${reqId}] No report type selected`);
        setProgressStage("error");
        setProgressError("Please select a report type before submitting");
        return;
      }

      console.log(`✅ [ReportWizard:${reqId}] Validation passed, starting report generation...`);
      
      // Working stage
      setProgressStage("working");
      setDebugPayload(data);

      let report;
      if (reportType === "comparison") {
        console.log(`🔄 [ReportWizard:${reqId}] Processing comparison report...`);
        report = await onSubmitComparison(data);
        comparisonPersistence.clearSaved();
      } else if (reportType === "vendor") {
        console.log(`🔄 [ReportWizard:${reqId}] Processing vendor report...`);
        report = await onSubmitVendor(data);
        vendorPersistence.clearSaved();
      } else if (reportType === "technology") {
        console.log(`🔄 [ReportWizard:${reqId}] Processing technology report...`);
        report = await onSubmitTechnology(data);
        technologyPersistence.clearSaved();
      } else if (reportType === "practice") {
        console.log(`🔄 [ReportWizard:${reqId}] Processing practice report (type: ${reportType})...`);
        console.log(`📊 [ReportWizard:${reqId}] Practice form data:`, data);
        report = await onSubmitPractice(data);
        practicePersistence.clearSaved();
      } else {
        console.error(`❌ [ReportWizard:${reqId}] Unknown report type: ${reportType}`);
        throw new Error(`Unknown report type: ${reportType}`);
      }

      if (report) {
        console.log(`✅ [ReportWizard:${reqId}] Report generated successfully:`, report);
        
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
        console.error(`❌ [ReportWizard:${reqId}] No report returned from submission`);
        setProgressStage("error");
        setProgressError("Report generation did not return a result");
      }
    } catch (error) {
      console.error(`💥 [ReportWizard:${reqId}] Error generating report:`, error);
      console.error(`💥 [ReportWizard:${reqId}] Error details:`, {
        name: error instanceof Error ? error.name : "Unknown",
        message: error instanceof Error ? error.message : String(error),
        stack: error instanceof Error ? error.stack : undefined,
      });
      
      setProgressStage("error");
      setProgressError(error instanceof Error ? error.message : "Failed to generate report. Please try again.");
    }
  };

  const steps = [
    { number: 0, title: "Type", description: "Select report type" },
    { number: 1, title: "Details", description: "Basic information" },
    { number: 2, title: "Context", description: "Additional details" },
    { number: 3, title: "Customise", description: "Adjust settings" },
    { number: 4, title: "Review", description: "Confirm & generate" },
  ];

  // Check if there's saved data for the current report type
  const hasSavedData = reportType && !showTemplates && (
    (reportType === 'comparison' && comparisonPersistence.hasSavedData()) ||
    (reportType === 'vendor' && vendorPersistence.hasSavedData()) ||
    (reportType === 'technology' && technologyPersistence.hasSavedData()) ||
    (reportType === 'practice' && practicePersistence.hasSavedData())
  );

  const handleCancelGeneration = () => {
    setProgressStage(null);
    setProgressError(undefined);
    setRequestId(undefined);
    setDebugPayload(undefined);
    toast({
      title: "Report generation cancelled",
      description: "You can restart the process at any time.",
    });
  };

  const handleClearCache = () => {
    if (reportType === 'comparison') comparisonPersistence.clearSaved();
    if (reportType === 'vendor') vendorPersistence.clearSaved();
    if (reportType === 'technology') technologyPersistence.clearSaved();
    if (reportType === 'practice') practicePersistence.clearSaved();
    
    toast({
      title: "Form data cleared",
      description: "All saved form data has been removed.",
    });
  };

  return (
    <>
      <ReportProgressModal
        open={progressStage !== null} 
        stage={progressStage || "validating"}
        error={progressError}
        requestId={requestId}
        debugPayload={debugPayload}
        isAdmin={isAdmin}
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
              <>
                <Button variant="ghost" size="sm" onClick={handleClearCache}>
                  Clear Saved Data
                </Button>
                <Button variant="ghost" size="sm" onClick={handleReset}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Reset
                </Button>
              </>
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
          {hasSavedData && step > 0 && (
            <Alert className="mb-6">
              <Info className="h-4 w-4" />
              <AlertDescription>
                Your progress is automatically saved. You can close this page and resume later.
              </AlertDescription>
            </Alert>
          )}

          {/* Wizard progress */}
          {reportType && (
            <div className="mb-8">
              <WizardProgress 
                steps={steps} 
                currentStep={step} 
                onStepClick={handleStepClick}
                reportType={reportType}
              />
            </div>
          )}

          {/* Custom Wizard Flow - standalone (has its own form) */}
          {customWizard && (() => {
            // Convert section-based schema to multi-step format if needed
            const convertSectionSchemaToSteps = (schema: any) => {
              if (!schema || schema.steps) {
                console.log('[ReportWizard] Schema already has steps or is invalid');
                return schema;
              }
              
              const { fields = [], sections = [] } = schema;
              
              // Check if this is a section-based schema (fields reference sections)
              const hasSectionReferences = fields.some((f: any) => f.section);
              
              if (!hasSectionReferences || sections.length === 0) {
                console.log('[ReportWizard] Not a section-based schema, keeping original');
                return schema;
              }
              
              // Convert sections to steps
              console.log('[ReportWizard] Converting section-based schema to multi-step format');
              const steps = sections.map((section: any) => ({
                id: section.id,
                title: section.title,
                description: section.description,
                fields: fields.filter((f: any) => f.section === section.id),
              })).filter((step: any) => step.fields.length > 0);
              
              console.log(`[ReportWizard] Converted ${sections.length} sections to ${steps.length} steps`);
              return { ...schema, steps };
            };
            
            const processedSchema = convertSectionSchemaToSteps(customWizard.form_schema);
            
            return (
              <Card>
                <CardHeader>
                  <CardTitle>{customWizard.name}</CardTitle>
                  <CardDescription>{customWizard.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  {processedSchema?.steps ? (
                    <MultiStepWizardForm
                      steps={processedSchema.steps}
                      onSubmit={async (wizardData) => {
                      try {
                        console.log('[ReportWizard] Custom wizard submission:', wizardData);
                        setProgressStage("validating");
                        
                        // Extract report title from common field names
                        const reportTitle = 
                          wizardData.reportName || 
                          wizardData['report-name'] || 
                          wizardData['project-name'] ||
                          wizardData.projectName ||
                          wizardData.name ||
                          customWizard.name;

                        console.log('[ReportWizard] Building report with title:', reportTitle);

                        const report = await buildReport({
                          title: reportTitle,
                          slug: `${customWizard.slug}-${Date.now()}`,
                          subject: reportTitle,
                          reportType: customWizard.wizard_type,
                          brief: {
                            entity: reportTitle,
                            objective: customWizard.description,
                            timeframe: "90",
                            tone: 50,
                            language: "English",
                            comparisonTargets: [],
                            keyQuestions: "",
                            additionalContext: JSON.stringify(wizardData, null, 2),
                            technicalityLevel: 50,
                          },
                          isConfidential: wizardData.isConfidential || false,
                          meta: {
                            wizard_id: customWizard.id,
                            wizard_data: wizardData,
                          },
                          onProgressUpdate: setProgressStage,
                          onError: (error, details) => {
                            console.error("[ReportWizard] Build error:", error, details);
                            setProgressStage("error");
                            setProgressError(error.message);
                            toast({
                              title: "Report generation failed",
                              description: error.message,
                              variant: "destructive",
                            });
                          },
                        });

                        if (report) {
                          console.log('[ReportWizard] Report generated successfully:', report);
                          setProgressStage("complete");
                          toast({
                            title: "Report generated!",
                            description: "Your custom report has been created successfully.",
                          });
                          setTimeout(() => navigate(`/d/${report.slug}`), 1000);
                        } else {
                          console.error('[ReportWizard] buildReport returned null');
                          setProgressStage("error");
                          setProgressError("Failed to generate report. Please try again.");
                          toast({
                            title: "Report generation failed",
                            description: "Please check your inputs and try again.",
                            variant: "destructive",
                          });
                        }
                      } catch (error: any) {
                        console.error("[ReportWizard] Submission error:", error);
                        setProgressStage("error");
                        setProgressError(error.message || "Failed to generate report");
                        toast({
                          title: "Error",
                          description: error.message || "An unexpected error occurred",
                          variant: "destructive",
                        });
                      }
                    }}
                      preview={false}
                    />
                  ) : (
                    <DynamicWizardForm
                      schema={processedSchema}
                      onSubmit={async (wizardData) => {
                      try {
                        setProgressStage("validating");
                        
                        const report = await buildReport({
                          title: wizardData.reportName || customWizard.name,
                          slug: `${customWizard.slug}-${Date.now()}`,
                          subject: wizardData.reportName || customWizard.name,
                          reportType: customWizard.wizard_type,
                          brief: {
                            entity: wizardData.reportName || customWizard.name,
                            objective: customWizard.description,
                            timeframe: "90",
                            tone: 50,
                            language: "English",
                            comparisonTargets: [],
                            keyQuestions: "",
                            additionalContext: JSON.stringify(wizardData, null, 2),
                            technicalityLevel: 50,
                          },
                          isConfidential: wizardData.isConfidential || false,
                          meta: {
                            wizard_id: customWizard.id,
                            wizard_data: wizardData,
                          },
                          onProgressUpdate: setProgressStage,
                          onError: (error, details) => {
                            console.error("Build error:", error, details);
                            setProgressStage("error");
                            setProgressError(error.message);
                          },
                        });

                        if (report) {
                          setProgressStage("complete");
                          toast({
                            title: "Report generated!",
                            description: "Your custom report has been created successfully.",
                          });
                          setTimeout(() => navigate(`/d/${report.slug}`), 1000);
                        }
                      } catch (error: any) {
                        console.error("Error:", error);
                        setProgressStage("error");
                        setProgressError(error.message || "Failed to generate report");
                      }
                    }}
                      preview={false}
                    />
                  )}
                </CardContent>
              </Card>
            );
          })()}

          {/* Standard wizard flow */}
          {!customWizard && (
            <>
              {/* Step 0: Report Type Selection or Template Selection - NO FORM WRAPPER */}
              {step === 0 && !showTemplates && (
                <div className="space-y-6">
                  <div className="text-center space-y-2">
                    <h2 className="text-3xl font-bold tracking-tight">Guided Report Builds</h2>
                    <p className="text-muted-foreground">
                      Select the type of report you want to create
                    </p>
                  </div>
                  
                  <ReportTypeSelector
                    selectedType={reportType || undefined}
                    onSelect={(type) => {
                      // Reset ALL forms before switching to prevent state leakage
                      comparisonForm.reset();
                      vendorForm.reset();
                      technologyForm.reset();
                      practiceForm.reset();
                      
                      // Clear any persisted data
                      comparisonPersistence.clearSaved();
                      vendorPersistence.clearSaved();
                      technologyPersistence.clearSaved();
                      practicePersistence.clearSaved();
                      
                      console.log(`[ReportWizard] Switched to report type: ${type}, all forms reset`);
                      
                      setReportType(type as "comparison" | "vendor" | "technology" | "practice");
                      setShowTemplates(true);
                    }}
                  />
                </div>
              )}

              {/* Template Selection - NO FORM WRAPPER */}
              {step === 0 && showTemplates && reportType && (
                <TemplateSelector
                  onSelect={handleTemplateSelect}
                />
              )}

              {/* Steps 1-4: Wrap ONLY this section in Form context */}
              {reportType && step > 0 && !showTemplates && (
                <Form {...(form as any)}>
                  <form 
                    onSubmit={form.handleSubmit(onSubmit)} 
                    onKeyDown={(e) => {
                      // Prevent Enter key from submitting the form from input fields
                      if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') {
                        e.preventDefault();
                      }
                    }}
                    className="space-y-6"
                  >
                    {/* Steps 1-3: Type-specific forms */}
                    {reportType === "comparison" && step < 4 && (
                      <ComparisonReportForm form={comparisonForm as any} currentStep={step} />
                    )}

                    {reportType === "vendor" && step < 4 && (
                      <VendorReportForm form={vendorForm as any} currentStep={step} />
                    )}

                    {reportType === "technology" && step < 4 && (
                      <TechnologyReportForm form={technologyForm as any} currentStep={step} />
                    )}

                    {reportType === "practice" && step < 4 && (
                      <PracticeReportForm form={practiceForm as any} currentStep={step} />
                    )}

                    {/* Review Step */}
                    {step === 4 && (
                      <ReviewStep
                        reportType={reportType}
                        formValues={form.getValues()}
                        onEdit={(stepNumber) => setStep(stepNumber)}
                      />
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

                      {/* Show Next or Generate button based on step */}
                      {step < 4 ? (
                        <Button
                          type="button"
                          onClick={handleNext}
                          disabled={isBuilding}
                        >
                          Next
                        </Button>
                      ) : (
                        <Button 
                          type="submit" 
                          disabled={isBuilding}
                          className="submit-button"
                        >
                          {isBuilding && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          {isBuilding ? "Generating..." : "Generate Report"}
                        </Button>
                      )}
                    </div>

                    {/* Generation progress */}
                    {isBuilding && (
                      <Card className="border-primary">
                        <CardContent className="pt-6">
                          <div className="flex items-center gap-3">
                            <Loader2 className="h-5 w-5 animate-spin text-primary" />
                            <div>
                              <p className="font-medium">Generating your report...</p>
                              <p className="text-sm text-muted-foreground">
                                This may take up to 5 minutes. Please don't close this page.
                              </p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    )}
                  </form>
                </Form>
              )}
            </>
          )}
        </div>
      </DashboardPage>
    </>
  );
}

const ReportWizard = () => {
  return (
    <DashboardLayout>
      <ReportWizardContent />
    </DashboardLayout>
  );
};

export default ReportWizard;
