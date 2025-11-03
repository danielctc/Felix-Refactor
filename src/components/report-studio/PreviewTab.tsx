import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThesysRenderer } from "./ThesysRenderer";
import { Alert, AlertDescription } from "@/components/ui/alert";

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
  if (!reportData) {
    return (
      <Alert>
        <AlertDescription>
          Generate a report in the Build tab to see a visually stunning preview here.
        </AlertDescription>
      </Alert>
    );
  }

  // Handle the data structure - reportData might have {error, component} or just {component}
  const displayData = reportData.component ? reportData : { component: reportData };

  console.log('PreviewTab rendering with data:', displayData);

  return (
    <div className="space-y-6">
      <ThesysRenderer data={displayData} />
    </div>
  );
}
