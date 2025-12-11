import { useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { DashboardLayout, useDashboardAuth } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { DynamicWizardForm, MultiStepWizardForm, trackWizardUsage } from "@/features/custom-wizards";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { useReportBuilder } from "@/features/reports/useReportBuilder";
import { useToast } from "@/hooks/use-toast";
import { Loader2, AlertCircle } from "lucide-react";
import { ReportProgressModal } from "@/components/ReportProgressModal";
import { ReportTypeSelector } from "@/features/report-wizard";
import { 
  getWizardSlugForReportType, 
  isValidWizardSlug, 
  REPORT_TYPE_WIZARD_MAPPING 
} from "@/features/report-wizard/reportTypeWizardMapping";
import { checkReportSystemHealth } from "@/lib/reportHealthCheck";
import { 
  extractPracticeConfig, 
  extractAgileConfig, 
  isAgileReport 
} from "@/features/report-wizard/practiceFieldExtractor";
import { extractReportSubject } from "@/features/custom-wizards/extractReportSubject";

function ReportWizardContent() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { toast } = useToast();
  const { buildReport, isBuilding } = useReportBuilder();
  const [progressStage, setProgressStage] = useState<"validating" | "working" | "combining" | "saving" | "complete" | "error" | null>(null);
  const [progressError, setProgressError] = useState<string>();
  const [requestId, setRequestId] = useState<string>();
  const [debugPayload, setDebugPayload] = useState<unknown>();
  const { isAdmin } = useDashboardAuth();
  
  // Custom wizard support
  const [customWizard, setCustomWizard] = useState<any>(null);
  const [isLoadingWizard, setIsLoadingWizard] = useState(false);
  
  // Credit check
  const [userCredits, setUserCredits] = useState<number | null>(null);
  const [isLoadingCredits, setIsLoadingCredits] = useState(true);
  const [isRequestingCredits, setIsRequestingCredits] = useState(false);

  console.log("[ReportWizard] Mounted", {
    isAdmin,
    searchParams: Object.fromEntries(searchParams.entries())
  });

  // Check user credits on mount
  useEffect(() => {
    async function checkCredits() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) {
          setIsLoadingCredits(false);
          return;
        }
        
        const { data: tokens, error } = await supabase
          .from("user_tokens")
          .select("tokens_remaining")
          .eq("user_id", user.id)
          .maybeSingle();
        
        if (error) {
          console.error("[ReportWizard] Error fetching credits:", error);
        }
        
        setUserCredits(tokens?.tokens_remaining ?? 0);
      } catch (err) {
        console.error("[ReportWizard] Credit check failed:", err);
      } finally {
        setIsLoadingCredits(false);
      }
    }
    
    checkCredits();
  }, []);

  const handleRequestMoreCredits = async () => {
    setIsRequestingCredits(true);
    try {
      const { data: { user } } = await supabase.auth.getUser();
      await supabase.functions.invoke('send-admin-alert', {
        body: {
          alertType: 'quota_exhausted',
          userEmail: user?.email || '',
          userName: user?.user_metadata?.full_name || user?.email?.split('@')[0],
          userId: user?.id,
          tokensRemaining: 0,
        }
      });
      toast({
        title: "Request sent!",
        description: "The Compare the Cloud team has been notified. We'll review your account shortly.",
      });
    } catch (error) {
      toast({
        title: "Failed to send request",
        description: "Please try again or contact support directly.",
        variant: "destructive",
      });
    } finally {
      setIsRequestingCredits(false);
    }
  };

  // Auto-load wizard from URL parameters
  useEffect(() => {
    async function loadWizard() {
      // Force session refresh before loading wizard
      try {
        const { data: { session }, error: sessionError } = await supabase.auth.getSession();
        console.log("[ReportWizard] Session check:", { 
          hasSession: !!session, 
          userId: session?.user?.id,
          error: sessionError 
        });
        
        if (!session) {
          console.log("[ReportWizard] No session, attempting refresh...");
          await supabase.auth.refreshSession();
        }
      } catch (err) {
        console.error("[ReportWizard] Session verification failed:", err);
      }

      const wizardId = searchParams.get("wizardId");
      const wizardSlug = searchParams.get("wizardSlug");
      const typeParam = searchParams.get("type");
      
      // Handle custom wizard by ID or slug
      if (wizardId || wizardSlug) {
        setIsLoadingWizard(true);
        console.log('[ReportWizard] Loading wizard via URL param:', { wizardId, wizardSlug });
        
        const queryBuilder = wizardId
          ? supabase.from("custom_wizards").select("*").eq("is_active", true).eq("is_published", true).eq("id", wizardId)
          : supabase.from("custom_wizards").select("*").eq("is_active", true).eq("is_published", true).eq("slug", wizardSlug);
        
        const { data, error } = await queryBuilder.maybeSingle();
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
          const validSlugs = Object.values(REPORT_TYPE_WIZARD_MAPPING).join(", ");
          console.error("[ReportWizard] No wizard found with slug/id:", { 
            wizardSlug, 
            wizardId,
            validSlugs,
            isValidSlug: wizardSlug ? isValidWizardSlug(wizardSlug) : false
          });
          toast({
            title: "Wizard not found",
            description: `Could not find wizard: ${wizardSlug || wizardId}. Valid slugs: ${validSlugs}`,
            variant: "destructive",
          });
          navigate("/reports/new");
        } else {
          console.log('[ReportWizard] Successfully loaded wizard:', data.name);
          setCustomWizard(data);
        }
        setIsLoadingWizard(false);
      } else if (typeParam && ["comparison", "vendor", "technology", "practice"].includes(typeParam)) {
        // Map report type to wizard slug using centralized mapping
        const targetSlug = getWizardSlugForReportType(typeParam);
        if (targetSlug) {
          setIsLoadingWizard(true);
          console.log(`[ReportWizard] Loading wizard for type ${typeParam} with slug: ${targetSlug}`);
          
          const { data, error } = await supabase
            .from("custom_wizards")
            .select("*")
            .eq("is_active", true)
            .eq("is_published", true)
            .eq("slug", targetSlug)
            .maybeSingle();
            
          console.log(`[ReportWizard] Query result for ${targetSlug}:`, { data, error, hasData: !!data });
          
          if (error || !data) {
            console.error(`No wizard found for ${typeParam}:`, error);
            toast({
              title: "Wizard not found",
              description: `Could not load ${typeParam} wizard`,
              variant: "destructive",
            });
            navigate("/reports/new");
          } else {
            console.log(`[ReportWizard] Loaded wizard for ${typeParam}:`, data.name);
            setCustomWizard(data);
          }
          setIsLoadingWizard(false);
        }
      }
    }
    
    loadWizard();
  }, [searchParams.get("wizardId"), searchParams.get("wizardSlug"), searchParams.get("type"), navigate, toast]);

  // Real-time status updates - listen to dashboard changes
  useEffect(() => {
    if (!progressStage || progressStage === 'complete' || progressStage === 'error') {
      return;
    }

    const reportSlug = searchParams.get('slug');
    if (!reportSlug) return;

    console.log('[ReportWizard] Setting up real-time listener for slug:', reportSlug);

    const channel = supabase
      .channel(`dashboard:${reportSlug}`)
      .on('postgres_changes', {
        event: 'UPDATE',
        schema: 'public',
        table: 'dashboard',
        filter: `slug=eq.${reportSlug}`
      }, (payload) => {
        console.log('[ReportWizard] Dashboard update received:', payload);
        const status = (payload.new as any).processing_status;
        
        if (status === 'failed') {
          setProgressStage('error');
          setProgressError((payload.new as any).processing_error || 'Report generation failed');
          toast({
            title: "Report Generation Failed",
            description: (payload.new as any).processing_error || 'Please try again',
            variant: "destructive"
          });
        } else if (status === 'completed') {
          setProgressStage('complete');
          toast({
            title: "Report Ready! 🎉",
            description: "Your report has been generated successfully"
          });
          setTimeout(() => navigate(`/reports`), 500);
        }
      })
      .subscribe();
    
    return () => {
      console.log('[ReportWizard] Cleaning up real-time listener');
      supabase.removeChannel(channel);
    };
  }, [progressStage, searchParams, navigate, toast]);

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

  // Show loading state
  if (isLoadingWizard || isLoadingCredits) {
    return (
      <DashboardPage
        title="Create New Report"
        description="Loading wizard..."
        breadcrumbs={[
          { label: "Dashboard", href: "/home" },
          { label: "Templates", href: "/reports/templates" },
          { label: "Loading..." },
        ]}
      >
        <div className="flex items-center justify-center h-64">
          <Loader2 className="h-8 w-8 animate-spin" />
        </div>
      </DashboardPage>
    );
  }

  // Show no credits message
  if (userCredits !== null && userCredits <= 0) {
    return (
      <DashboardPage
        title="Create New Report"
        description="You need credits to generate reports"
        breadcrumbs={[
          { label: "Dashboard", href: "/home" },
          { label: "Templates", href: "/reports/templates" },
          { label: "New Report" },
        ]}
      >
        <div className="mx-auto max-w-2xl">
          <Alert variant="destructive" className="mb-6">
            <AlertCircle className="h-4 w-4" />
            <AlertTitle>No Credits Available</AlertTitle>
            <AlertDescription className="mt-2 space-y-3">
              <p>You've used all your available credits to generate reports.</p>
              <p className="text-sm opacity-80">
                To request more credits, click below to notify the Compare the Cloud team.
              </p>
              <div className="flex gap-3 mt-4">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleRequestMoreCredits}
                  disabled={isRequestingCredits}
                >
                  {isRequestingCredits ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Sending request...
                    </>
                  ) : (
                    'Request More Credits'
                  )}
                </Button>
                <Button variant="ghost" size="sm" onClick={() => navigate("/reports")}>
                  View My Reports
                </Button>
              </div>
            </AlertDescription>
          </Alert>
        </div>
      </DashboardPage>
    );
  }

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
        title={customWizard ? customWizard.name : "Create New Report"}
        description={customWizard ? customWizard.description : "Generate a custom research report tailored to your needs"}
        breadcrumbs={[
          { label: "Dashboard", href: "/home" },
          { label: "Templates", href: "/reports/templates" },
          { label: customWizard ? customWizard.name : "New Report" },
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
        <div className="mx-auto max-w-4xl">
          {/* Custom Wizard Flow */}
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
                        
                        // Check system health before starting
                        const healthCheck = await checkReportSystemHealth();
                        if (!healthCheck.isHealthy) {
                          console.error('[ReportWizard] System health check failed:', healthCheck.message);
                          toast({
                            title: "System Temporarily Unavailable",
                            description: healthCheck.message,
                            variant: "destructive",
                          });
                          return;
                        }
                        
                        setProgressStage("validating");
                        
                        // Track wizard usage
                        await trackWizardUsage(customWizard.id);
                        
                        // Extract the proper subject (vendor/technology name) and title
                        const { subject: reportSubject, title: reportTitle } = extractReportSubject(
                          wizardData as Record<string, unknown>,
                          customWizard.wizard_type,
                          customWizard.name
                        );

                        console.log('[ReportWizard] Building report:', { reportTitle, reportSubject });

                        // Extract practice/agile enhancement configs for practice reports
                        const practiceEnhancement = customWizard.wizard_type === 'practice'
                          ? extractPracticeConfig(wizardData, customWizard.name, customWizard.wizard_type)
                          : null;
                        
                        const isAgile = isAgileReport(wizardData, customWizard.slug, customWizard.name);
                        const agileRolloutConfig = isAgile 
                          ? extractAgileConfig(wizardData, customWizard.name)
                          : null;
                        
                        console.log('[ReportWizard] Enhancement configs:', {
                          isPractice: customWizard.wizard_type === 'practice',
                          isAgile,
                          hasPracticeEnhancement: !!practiceEnhancement,
                          hasAgileConfig: !!agileRolloutConfig,
                        });

                        const report = await buildReport({
                          title: reportTitle,
                          slug: `${customWizard.slug}-${Date.now()}`,
                          subject: reportSubject,
                          reportType: customWizard.wizard_type,
                          brief: {
                            entity: reportSubject,
                            objective: customWizard.description,
                            timeframe: "90",
                            tone: 50,
                            language: "English",
                            comparisonTargets: [],
                            keyQuestions: "",
                            additionalContext: JSON.stringify(wizardData, null, 2),
                            technicalityLevel: 50,
                          },
                          practiceEnhancement: practiceEnhancement || undefined,
                          agileRolloutConfig: agileRolloutConfig || undefined,
                          isConfidential: wizardData.isConfidential || false,
                          meta: {
                            wizard_id: customWizard.id,
                            wizard_slug: customWizard.slug,
                            wizard_name: customWizard.name,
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
                            title: "Report is generating!",
                            description: "We'll email you when it's ready. Redirecting to your reports...",
                          });
                          
                          // Send email notification
                          (async () => {
                            try {
                              const { data: { user } } = await supabase.auth.getUser();
                              if (user?.email) {
                                await supabase.functions.invoke('send-email', {
                                  body: {
                                    templateKey: 'report_completed',
                                    recipientEmail: user.email,
                                    variables: {
                                      reportTitle: reportTitle || 'Your report',
                                      userName: user.email.split('@')[0],
                                      reportUrl: `${window.location.origin}/d/${report.slug || `${customWizard.slug}-${Date.now()}`}`
                                    }
                                  }
                                });
                                console.log('[ReportWizard] Email notification queued');
                              }
                            } catch (error) {
                              console.error('[ReportWizard] Failed to queue email:', error);
                            }
                          })();
                          
                          setTimeout(() => navigate('/reports'), 500);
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
                        // Check system health before starting
                        const healthCheck = await checkReportSystemHealth();
                        if (!healthCheck.isHealthy) {
                          console.error('[ReportWizard] System health check failed:', healthCheck.message);
                          toast({
                            title: "System Temporarily Unavailable",
                            description: healthCheck.message,
                            variant: "destructive",
                          });
                          return;
                        }
                        
                        setProgressStage("validating");
                        
                        // Track wizard usage
                        await trackWizardUsage(customWizard.id);
                        
                        // Extract the proper subject (vendor/technology name) and title
                        const { subject: reportSubject, title: reportTitle } = extractReportSubject(
                          wizardData as Record<string, unknown>,
                          customWizard.wizard_type,
                          customWizard.name
                        );

                        console.log('[ReportWizard:DynamicForm] Building report:', { reportTitle, reportSubject });

                        const practiceEnhancement = customWizard.wizard_type === 'practice'
                          ? extractPracticeConfig(wizardData, customWizard.name, customWizard.wizard_type)
                          : null;
                        
                        const isAgile = isAgileReport(wizardData, customWizard.slug, customWizard.name);
                        const agileRolloutConfig = isAgile 
                          ? extractAgileConfig(wizardData, customWizard.name)
                          : null;
                        
                        console.log('[ReportWizard:DynamicForm] Enhancement configs:', {
                          isPractice: customWizard.wizard_type === 'practice',
                          isAgile,
                          hasPracticeEnhancement: !!practiceEnhancement,
                          hasAgileConfig: !!agileRolloutConfig,
                        });

                        const report = await buildReport({
                          title: reportTitle,
                          slug: `${customWizard.slug}-${Date.now()}`,
                          subject: reportSubject,
                          reportType: customWizard.wizard_type,
                          brief: {
                            entity: reportSubject,
                            objective: customWizard.description,
                            timeframe: "90",
                            tone: 50,
                            language: "English",
                            comparisonTargets: [],
                            keyQuestions: "",
                            additionalContext: JSON.stringify(wizardData, null, 2),
                            technicalityLevel: 50,
                          },
                          practiceEnhancement: practiceEnhancement || undefined,
                          agileRolloutConfig: agileRolloutConfig || undefined,
                          isConfidential: wizardData.isConfidential || false,
                          meta: {
                            wizard_id: customWizard.id,
                            wizard_slug: customWizard.slug,
                            wizard_name: customWizard.name,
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
                            title: "Report is generating!",
                            description: "We'll email you when it's ready. Redirecting to your reports...",
                          });
                          
                          // Send email notification
                          (async () => {
                            try {
                              const { data: { user } } = await supabase.auth.getUser();
                              if (user?.email) {
                                await supabase.functions.invoke('send-email', {
                                  body: {
                                    templateKey: 'report_completed',
                                    recipientEmail: user.email,
                                    variables: {
                                      reportTitle: reportTitle || 'Your report',
                                      userName: user.email.split('@')[0],
                                      reportUrl: `${window.location.origin}/d/${report.slug || `${customWizard.slug}-${Date.now()}`}`
                                    }
                                  }
                                });
                                console.log('[ReportWizard:DynamicForm] Email notification queued');
                              }
                            } catch (error) {
                              console.error('[ReportWizard:DynamicForm] Failed to queue email:', error);
                            }
                          })();
                          
                          setTimeout(() => navigate('/reports'), 500);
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

          {/* Report Type Selection - shown when no wizard is loaded */}
          {!customWizard && (
            <div className="space-y-6">
              <div className="text-center space-y-2">
                <h2 className="text-3xl font-bold tracking-tight">Guided Report Builds</h2>
                <p className="text-muted-foreground">
                  Select the type of report you want to create
                </p>
              </div>
              
              <ReportTypeSelector
                onSelect={(type) => {
                  // No navigation needed - ReportTypeSelector now handles navigation
                  console.log(`[ReportWizard] Report type selected: ${type}`);
                }}
              />
            </div>
          )}
        </div>
      </DashboardPage>
    </>
  );
}

export default function ReportWizard() {
  return (
    <DashboardLayout>
      <ReportWizardContent />
    </DashboardLayout>
  );
}
