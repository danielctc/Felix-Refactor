import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Landing from "./pages/Landing";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import GeneratedDashboard from "./pages/GeneratedDashboard";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import Reports from "./pages/Reports";
import ReportBuilder from "./pages/ReportBuilder";
import Partners from "./pages/Partners";
import Settings from "./pages/Settings";
import Dashboards from "./pages/Dashboards";
import Searches from "./pages/Searches";
import AdminUsers from "./pages/AdminUsers";
import AdminDesigner from "./pages/AdminDesigner";
import AdminAdvertisements from "./pages/AdminAdvertisements";
import AdminAnalytics from "./pages/AdminAnalytics";
import AdminDesignSystem from "./pages/AdminDesignSystem";
import AdminPartners from "./pages/AdminPartners";
// import AdminPrompts from "./pages/AdminPrompts"; // Temporarily disabled - database schema mismatch
import ThesysDesigner from "./pages/ThesysDesigner";
import AdminDemoReport from "./pages/AdminDemoReport";
import AdminC1UI from "./pages/AdminC1UI";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/home" element={<Index />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/dashboard" element={<GeneratedDashboard />} />
          <Route path="/d/:slug" element={<Dashboard />} />
          <Route path="/dashboards" element={<Dashboards />} />
          <Route path="/searches" element={<Searches />} />
          <Route path="/reports/build" element={<ReportBuilder />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/design-system" element={<AdminDesignSystem />} />
          <Route path="/admin/designer" element={<AdminDesigner />} />
          <Route path="/admin/advertisements" element={<AdminAdvertisements />} />
          <Route path="/admin/analytics" element={<AdminAnalytics />} />
          <Route path="/admin/partners" element={<AdminPartners />} />
          {/* <Route path="/admin/prompts" element={<AdminPrompts />} /> */}
          <Route path="/admin/thesys" element={<ThesysDesigner />} />
          <Route path="/admin/demo-report" element={<AdminDemoReport />} />
          <Route path="/admin/c1-ui" element={<AdminC1UI />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </>
  </QueryClientProvider>
);

export default App;
