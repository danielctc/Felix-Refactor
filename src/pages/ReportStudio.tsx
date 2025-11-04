import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BuilderTab } from "@/components/report-studio/BuilderTab";
import { PreviewTab } from "@/components/report-studio/PreviewTab";
import { FileText, Eye } from "lucide-react";

const ReportStudio = () => {
  const [generatedReport, setGeneratedReport] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("build");

  const handleReportGenerated = (report: any) => {
    setGeneratedReport(report.content); // Extract content from report
    // Optionally switch to preview tab
    setActiveTab("preview");
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Studio"
        description="Build and preview Thesys-powered reports with structured layouts"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Report Studio" },
        ]}
      >
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
...
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default ReportStudio;
