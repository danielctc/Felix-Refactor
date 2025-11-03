import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { GenUIRenderer } from "@/components/GenUIRenderer";

interface PreviewTabProps {
  reportData?: any | null;
}

// Example demo data
const DEMO_DATA = {
  component: {
    component: "Card",
    props: {
      children: [{
        component: "CardHeader",
        props: {
          title: "Demo Report Preview",
          subtitle: "Generate a report in the Build tab to see real data"
        }
      }]
    }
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
          <GenUIRenderer c1Response={JSON.stringify(displayData)} />
        </CardContent>
      </Card>
    </div>
  );
}
