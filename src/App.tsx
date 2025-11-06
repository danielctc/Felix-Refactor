import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import { useEffect } from "react";
import { useDashboardAuth } from "@/features/dashboards/auth";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Reports from "./pages/Reports";
import ReportWizard from "./pages/ReportWizard";
import Partners from "./pages/Partners";
import Settings from "./pages/Settings";
import Dashboards from "./pages/Dashboards";

import AdminUsers from "./pages/AdminUsers";
import AdminAdvertisements from "./pages/AdminAdvertisements";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminDesignSystem from "./pages/AdminDesignSystem";
import AdminPartners from "./pages/AdminPartners";
import ReportStudio from "./pages/ReportStudio";
import AdminPrompts from "./pages/AdminPrompts";
import AdminControlFrames from "./pages/AdminControlFrames";
import AdminReferenceSources from "./pages/AdminReferenceSources";
import AdminReportTypes from "./pages/AdminReportTypes";
import AdminReportCosts from "./pages/AdminReportCosts";
import AdminSettings from "./pages/AdminSettings";
import PendingApproval from "./pages/PendingApproval";

const queryClient = new QueryClient();

// Theme enforcement wrapper for non-admin users
function ThemeEnforcer({ children }: { children: React.ReactNode }) {
  const { isAdmin, loading } = useDashboardAuth();

  useEffect(() => {
    if (!loading && !isAdmin) {
      // Force dark mode for non-admin users
      document.documentElement.classList.add('dark');
      document.documentElement.classList.remove('light');
    }
  }, [isAdmin, loading]);

  return <>{children}</>;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="dark" enableSystem={false} forcedTheme={undefined}>
      <ThemeEnforcer>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/home" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/pending-approval" element={<PendingApproval />} />
            <Route path="/d/:slug" element={<Dashboard />} />
            <Route path="/dashboards" element={<Dashboards />} />
            <Route path="/reports/new" element={<ReportWizard />} />
            <Route path="/reports/build" element={<ReportWizard />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/partners" element={<Partners />} />
            <Route path="/settings" element={<Settings />} />
            <Route path="/admin/users" element={<AdminUsers />} />
            <Route path="/admin/design-system" element={<AdminDesignSystem />} />
            <Route path="/admin/studio" element={<ReportStudio />} />
            <Route path="/admin/report-types" element={<AdminReportTypes />} />
            <Route path="/admin/advertisements" element={<AdminAdvertisements />} />
            <Route path="/admin/analytics" element={<AdminAnalytics />} />
            <Route path="/admin/partners" element={<AdminPartners />} />
            <Route path="/admin/prompts" element={<AdminPrompts />} />
            <Route path="/admin/control-frames" element={<AdminControlFrames />} />
            <Route path="/admin/reference-sources" element={<AdminReferenceSources />} />
            <Route path="/admin/report-costs" element={<AdminReportCosts />} />
            <Route path="/admin/settings" element={<AdminSettings />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </ThemeEnforcer>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
