import { Suspense } from "react";
import * as React from "react";
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, useLocation } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { GlobalFontProvider } from "@/components/GlobalFontProvider";
import { NotificationProvider } from "@/components/NotificationProvider";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Reports from "./pages/Reports";
import Report from "./pages/Report";
import ReportWizard from "./pages/ReportWizard";
import PartnersDirectory from "./pages/PartnersDirectory";
import Settings from "./pages/Settings";
import Dashboards from "./pages/Dashboards";

import AdminUsers from "./pages/AdminUsers";
import AdminSEO from "./pages/AdminSEO";
import AdminEdgeFunctionErrors from "./pages/AdminEdgeFunctionErrors";
import AdminAdvertisements from "./pages/AdminAdvertisements";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminDesignSystem from "./pages/AdminDesignSystem";
import AdminChartSystem from "./pages/AdminChartSystem";
import AdminPartners from "./pages/AdminPartners";
import AdminReports from "./pages/AdminReports";
import AdminProducts from "./pages/AdminProducts";

import GeneratePlaceholderImages from "./pages/GeneratePlaceholderImages";
import ReportStudio from "./pages/ReportStudio";
import AdminPrompts from "./pages/AdminPrompts";
import AdminPromptAnalytics from "./pages/AdminPromptAnalytics";
import AdminPromptComparison from "./pages/AdminPromptComparison";
import AdminControlFrames from "./pages/AdminControlFrames";
import AdminReferenceSources from "./pages/AdminReferenceSources";
import AdminReportTypes from "./pages/AdminReportTypes";
import AdminReportCosts from "./pages/AdminReportCosts";
import AdminUsageManagement from "./pages/AdminUsageManagement";
import AdminSettings from "./pages/AdminSettings";
import AdminTools from "./pages/AdminTools";
import AdminPromptExperiments from "./pages/AdminPromptExperiments";
import AdminReportCache from "./pages/AdminReportCache";
import AdminReportHealth from "./pages/AdminReportHealth";
import AdminBentoManagement from "./pages/AdminBentoManagement";
import AdminBentoImageManager from "./pages/AdminBentoImageManager";
import AdminCustomWizards from "./pages/AdminCustomWizards";
import AdminComponentLibrary from "./pages/AdminComponentLibrary";
import AdminWizardMarketplace from "./pages/AdminWizardMarketplace";
import AdminFeaturedContent from "./pages/AdminFeaturedContent";
import AdminStuckReports from "./pages/AdminStuckReports";
import AdminDashboardCustomizer from "./pages/AdminDashboardCustomizer";
import OxfordReports from "./pages/admin/OxfordReports";
import AIModelRouting from "./pages/admin/AIModelRouting";
import TestPhase15System from "./pages/TestPhase15System";
import PendingApproval from "./pages/PendingApproval";
import GanttDemo from "./pages/GanttDemo";
import TestAdoptionCurves from "./pages/TestAdoptionCurves";
import ReportTemplates from "./pages/ReportTemplates";
import TestEnrichmentService from "./pages/TestEnrichmentService";
import TechChartsDemo from "./pages/TechChartsDemo";
import AdminPerplexityTest from "./pages/AdminPerplexityTest";
import ChartAudit from "./pages/admin/ChartAudit";
import MyReports from "./pages/MyReports";
import TestBot from "./pages/TestBot";
import PremiumDeepResearch from "./pages/PremiumDeepResearch";
import PremiumDeepResearchDetail from "./pages/PremiumDeepResearchDetail";
import PremiumProspects from "./pages/PremiumProspects";
import PremiumProspectsQuery from "./pages/PremiumProspectsQuery";
import PremiumProspectDetail from "./pages/PremiumProspectDetail";
import PremiumEnrichmentLibrary from "./pages/PremiumEnrichmentLibrary";
import PremiumLeadEnrichment from "./pages/PremiumLeadEnrichment";
import PremiumLeadEnrichmentDetail from "./pages/PremiumLeadEnrichmentDetail";
import PremiumMonitors from "./pages/PremiumMonitors";
import PremiumMonitorDetail from "./pages/PremiumMonitorDetail";
import PremiumSearch from "./pages/PremiumSearch";
import Premium from "./pages/Premium";
import AdminTypography from "./pages/AdminTypography";
import ReportTypography from "./pages/admin/ReportTypography";
import EmailManagement from "./pages/EmailManagement";
import GuideManagement from "./pages/admin/GuideManagement";
import Guide from "./pages/Guide";
import { Navigate } from "react-router-dom";

const queryClient = new QueryClient();

const ThemeManager = () => {
  // Reports now respect user's theme preference instead of forcing dark mode
  return null;
};

const App = () => {
  console.log("App.tsx: Rendering App component");
  
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider 
        attribute="class" 
        defaultTheme="light" 
        enableSystem={false}
        storageKey="felix-theme"
      >
        <GlobalFontProvider>
          <NotificationProvider>
            <Toaster />
            <Sonner />
          <BrowserRouter>
            <ThemeManager />
            <Suspense fallback={
              <div className="flex min-h-screen items-center justify-center bg-background">
                <div className="text-lg text-foreground">Loading application...</div>
              </div>
            }>
            <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/my-reports" element={<MyReports />} />
            {/* Redirect old routes to new unified page */}
            <Route path="/home" element={<Navigate to="/my-reports" replace />} />
            <Route path="/dashboards" element={<Navigate to="/my-reports" replace />} />
            <Route path="/reports" element={<Navigate to="/my-reports" replace />} />
            <Route path="/reports/templates" element={<Navigate to="/my-reports" replace />} />
            {/* Keep functional routes */}
            <Route path="/auth" element={<Auth />} />
            <Route path="/pending-approval" element={<PendingApproval />} />
            <Route path="/d/:slug" element={<Dashboard />} />
            <Route path="/reports/new" element={<ReportWizard />} />
            <Route path="/reports/:slug" element={<Report />} />
            <Route path="/partners" element={<PartnersDirectory />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/admin/seo" element={<AdminSEO />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/edge-function-errors" element={<AdminEdgeFunctionErrors />} />
            <Route path="/admin/design-system" element={<AdminDesignSystem />} />
            <Route path="/admin/chart-system" element={<AdminChartSystem />} />
            <Route path="/report-studio" element={<ReportStudio />} />
            <Route path="/pending-approval" element={<PendingApproval />} />
            <Route path="/admin/report-types" element={<AdminReportTypes />} />
            <Route path="/admin/generate-placeholder-images" element={<GeneratePlaceholderImages />} />
            <Route path="/admin/advertisements" element={<AdminAdvertisements />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
            <Route path="/admin/reports" element={<AdminReports />} />
            <Route path="/admin/partners" element={<AdminPartners />} />
            <Route path="/admin/prompts" element={<AdminPrompts />} />
            <Route path="/admin/prompt-analytics" element={<AdminPromptAnalytics />} />
        <Route path="/admin/prompt-experiments" element={<AdminPromptExperiments />} />
        <Route path="/admin/prompt-comparison" element={<AdminPromptComparison />} />
            <Route path="/admin/report-health" element={<AdminReportHealth />} />
            <Route path="/admin/stuck-reports" element={<AdminStuckReports />} />
            <Route path="/admin/control-frames" element={<AdminControlFrames />} />
            <Route path="/admin/reference-sources" element={<AdminReferenceSources />} />
            <Route path="/admin/report-costs" element={<AdminReportCosts />} />
            <Route path="/admin/usage" element={<AdminUsageManagement />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            <Route path="/admin/tools" element={<AdminTools />} />
            <Route path="/admin/report-cache" element={<AdminReportCache />} />
            <Route path="/admin/bento-management" element={<AdminBentoManagement />} />
            <Route path="/admin/bento-images" element={<AdminBentoImageManager />} />
          <Route path="/admin/custom-wizards" element={<AdminCustomWizards />} />
          <Route path="/admin/component-library" element={<AdminComponentLibrary />} />
          <Route path="/admin/wizard-marketplace" element={<AdminWizardMarketplace />} />
            <Route path="/admin/dashboard-customizer" element={<AdminDashboardCustomizer />} />
            <Route path="/admin/featured-content" element={<AdminFeaturedContent />} />
            <Route path="/admin/perplexity-test" element={<AdminPerplexityTest />} />
            <Route path="/admin/chart-audit" element={<ChartAudit />} />
            <Route path="/admin/products" element={<AdminProducts />} />
            <Route path="/admin/oxford-reports" element={<OxfordReports />} />
            <Route path="/admin/ai-model-routing" element={<AIModelRouting />} />
            <Route path="/admin/typography" element={<AdminTypography />} />
            <Route path="/admin/report-typography" element={<ReportTypography />} />
            <Route path="/test-bot" element={<TestBot />} />
            <Route path="/test-phase15-system" element={<TestPhase15System />} />
            <Route path="/gantt-demo" element={<GanttDemo />} />
            <Route path="/test-adoption-curves" element={<TestAdoptionCurves />} />
            <Route path="/test-enrichment-service" element={<TestEnrichmentService />} />
            <Route path="/tech-charts-demo" element={<TechChartsDemo />} />
            <Route path="/premium" element={<Premium />} />
            <Route path="/premium/deep-research" element={<PremiumDeepResearch />} />
            <Route path="/premium/deep-research/:reportId" element={<PremiumDeepResearchDetail />} />
            <Route path="/premium/search" element={<PremiumSearch />} />
            <Route path="/premium/monitors" element={<PremiumMonitors />} />
            <Route path="/premium/monitors/:monitorId" element={<PremiumMonitorDetail />} />
            <Route path="/premium/prospects" element={<PremiumProspects />} />
            <Route path="/premium/prospects/query" element={<PremiumProspectsQuery />} />
            <Route path="/premium/prospects/enrichment-library" element={<PremiumEnrichmentLibrary />} />
            <Route path="/premium/prospects/:listId" element={<PremiumProspectDetail />} />
            <Route path="/premium/lead-enrichment" element={<PremiumLeadEnrichment />} />
            <Route path="/premium/lead-enrichment/:jobId" element={<PremiumLeadEnrichmentDetail />} />
            <Route path="/admin/email-management" element={<EmailManagement />} />
            <Route path="/admin/guide-management" element={<GuideManagement />} />
            <Route path="/guide" element={<Guide />} />
            <Route path="/guide/:sectionSlug/:pageSlug" element={<Guide />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
            </Routes>
          </Suspense>
        </BrowserRouter>
          </NotificationProvider>
        </GlobalFontProvider>
      </ThemeProvider>
    </QueryClientProvider>
  );
};

export default App;
