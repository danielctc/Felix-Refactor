import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { C1Component } from "@/components/C1Component";
import type { C1ReportData } from "@/features/dashboards/c1/types";

interface PreviewTabProps {
  reportData?: C1ReportData | null;
}

// Example demo data
const DEMO_DATA: C1ReportData = {
  title: "Cloud Infrastructure Report - Preview",
  summary: "This is a preview of how your C1-generated report will look. The actual content will be generated based on your prompts and configuration.",
  sentiment: {
    overall: "positive",
    score: 85,
    quotes: [
      {
        quote: "The migration to cloud infrastructure exceeded our expectations.",
        sentiment: "positive",
        source: "CTO, Example Corp"
      }
    ]
  },
  skills: {
    radar: [
      { name: "Scalability", score: 90 },
      { name: "Security", score: 85 },
      { name: "Performance", score: 88 },
      { name: "Cost Efficiency", score: 75 }
    ]
  },
  costs: {
    total_cost: 500000,
    currency: "GBP",
    items: [
      { label: "Compute Resources", amount: 250000, period: "annual" },
      { label: "Storage", amount: 150000, period: "annual" },
      { label: "Networking", amount: 100000, period: "annual" }
    ]
  },
  partners: {
    summary: "Recommended partners for your cloud journey",
    items: []
  }
};

export function PreviewTab({ reportData }: PreviewTabProps) {
  const displayData = reportData || DEMO_DATA;

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Report Preview</CardTitle>
          <CardDescription>
            {reportData 
              ? "Preview of your generated report" 
              : "Demo preview - generate a report in the Build tab to see real data"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <C1Component data={displayData} />
        </CardContent>
      </Card>
    </div>
  );
}
