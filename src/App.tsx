import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { ThemeProvider } from "next-themes";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import GeneratedDashboard from "./pages/GeneratedDashboard";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Reports from "./pages/Reports";
import ReportBuilder from "./pages/ReportBuilder";
import ProtectedReportBuilder from "./pages/ProtectedReportBuilder";
import ReportWizard from "./pages/ReportWizard";
import Partners from "./pages/Partners";
import Settings from "./pages/Settings";
import Dashboards from "./pages/Dashboards";

import AdminUsers from "./pages/AdminUsers";
import AdminAdvertisements from "./pages/AdminAdvertisements";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminDesignSystem from "./pages/AdminDesignSystem";
import AdminPartners from "./pages/AdminPartners";
import ComponentShowcase from "./pages/ComponentShowcase";
import ReportStudio from "./pages/ReportStudio";
import AdminReportTypes from "./pages/AdminReportTypes";
import AdminPrompts from "./pages/AdminPrompts";
import AdminSettings from "./pages/AdminSettings";
import AdminControlFrames from "./pages/AdminControlFrames";
import PendingApproval from "./pages/PendingApproval";
import RubeMcpTest from "./pages/RubeMcpTest";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/home" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/pending-approval" element={<PendingApproval />} />
          <Route path="/dashboard" element={<GeneratedDashboard />} />
          <Route path="/d/:slug" element={<Dashboard />} />
          <Route path="/dashboards" element={<Dashboards />} />
          <Route path="/reports/new" element={<ReportWizard />} />
          <Route path="/reports/build" element={<ProtectedReportBuilder />} />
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
          <Route path="/admin/c1-ui" element={<ComponentShowcase />} />
          <Route path="/admin/prompts" element={<AdminPrompts />} />
          <Route path="/admin/control-frames" element={<AdminControlFrames />} />
          <Route path="/rube-mcp-test" element={<RubeMcpTest />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </ThemeProvider>
  </QueryClientProvider>
);

export default App;
