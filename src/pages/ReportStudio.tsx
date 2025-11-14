import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BuilderTab } from "@/components/report-studio/BuilderTab";
import { PreviewTab } from "@/components/report-studio/PreviewTab";
import { ReportLayoutDesigner } from "@/features/bento-layout/ReportLayoutDesigner";
import { FileText, Eye, LayoutGrid } from "lucide-react";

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
          { label: "Overview", href: "/home" },
          { label: "Report Studio" },
        ]}
      >
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="build" className="flex items-center gap-2">
              <FileText className="h-4 w-4" />
              Builder
            </TabsTrigger>
            <TabsTrigger value="designer" className="flex items-center gap-2">
              <LayoutGrid className="h-4 w-4" />
              Designer
            </TabsTrigger>
            <TabsTrigger value="preview" className="flex items-center gap-2">
              <Eye className="h-4 w-4" />
              Preview
            </TabsTrigger>
          </TabsList>

          <TabsContent value="build" className="flex-1">
            <BuilderTab onReportGenerated={handleReportGenerated} />
          </TabsContent>

          <TabsContent value="designer" className="flex-1 h-[calc(100vh-16rem)]">
            <ReportLayoutDesigner />
          </TabsContent>

          <TabsContent value="preview" className="flex-1">
            <PreviewTab reportData={generatedReport} />
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default ReportStudio;
