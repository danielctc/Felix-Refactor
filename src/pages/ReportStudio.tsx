import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { BuilderTab } from "@/components/report-studio/BuilderTab";
import { DesignerTab } from "@/components/report-studio/DesignerTab";
import { PreviewTab } from "@/components/report-studio/PreviewTab";
import { FileText, Palette, Eye } from "lucide-react";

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
        description="Build, design, and preview C1-powered reports in one unified workspace"
      >
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-3 lg:w-auto">
            <TabsTrigger value="build" className="gap-2">
              <FileText className="h-4 w-4" />
              <span className="hidden sm:inline">Build</span>
            </TabsTrigger>
            <TabsTrigger value="design" className="gap-2">
              <Palette className="h-4 w-4" />
              <span className="hidden sm:inline">Design</span>
            </TabsTrigger>
            <TabsTrigger value="preview" className="gap-2">
              <Eye className="h-4 w-4" />
              <span className="hidden sm:inline">Preview</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="build" className="mt-6">
            <BuilderTab onReportGenerated={handleReportGenerated} />
          </TabsContent>

          <TabsContent value="design" className="mt-6">
            <DesignerTab />
          </TabsContent>

          <TabsContent value="preview" className="mt-6">
            <PreviewTab reportData={generatedReport} />
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
};

export default ReportStudio;
