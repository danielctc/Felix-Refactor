import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import Dashboard from "./pages/Dashboard";
import Dashboards from "./pages/Dashboards";
import Searches from "./pages/Searches";
import Reports from "./pages/Reports";
import Partners from "./pages/Partners";
import Settings from "./pages/Settings";
import Auth from "./pages/Auth";
import NotFound from "./pages/NotFound";
import AdminOverview from "./pages/AdminOverview";
import AdminPrompts from "./pages/AdminPrompts";
import AdminPartnerWeighting from "./pages/AdminPartnerWeighting";
import AdminEmailAlerts from "./pages/AdminEmailAlerts";
import AdminSystem from "./pages/AdminSystem";
import AdminSettings from "./pages/AdminSettings";
import AdminUsers from "./pages/AdminUsers";
import AdminDesigner from "./pages/AdminDesigner";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route path="/dashboards" element={<Dashboards />} />
          <Route path="/searches" element={<Searches />} />
          <Route path="/reports" element={<Reports />} />
          <Route path="/partners" element={<Partners />} />
          <Route path="/settings" element={<Settings />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/d/:slug" element={<Dashboard />} />
          <Route path="/admin/overview" element={<AdminOverview />} />
          <Route path="/admin/prompts" element={<AdminPrompts />} />
          <Route path="/admin/partner-weighting" element={<AdminPartnerWeighting />} />
          <Route path="/admin/email-alerts" element={<AdminEmailAlerts />} />
          <Route path="/admin/system" element={<AdminSystem />} />
          <Route path="/admin/settings" element={<AdminSettings />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/designer" element={<AdminDesigner />} />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
