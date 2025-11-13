import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { ReportTypesTable } from "@/features/admin/report-types";
import { Button } from "@/components/ui/button";
import { FileDown } from "lucide-react";

export default function AdminReportTypes() {
  const handleDownloadPrompt = () => {
    window.open('/docs/chatgpt-wizard-generator-prompt.md', '_blank');
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Report Types"
        description="Manage report type configurations and view expected output schemas"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Report Types" },
        ]}
        actions={
          <Button onClick={handleDownloadPrompt} variant="outline" className="gap-2">
            <FileDown className="h-4 w-4" />
            ChatGPT Wizard Prompt
          </Button>
        }
      >
        <ReportTypesTable />
      </DashboardPage>
    </DashboardLayout>
  );
}
