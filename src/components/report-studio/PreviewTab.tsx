import { useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ThesysRenderer } from "./ThesysRenderer";
import { ComparisonReportRenderer } from "./ComparisonReportRenderer";
import { ReportThemeProvider } from "./ReportThemeProvider";
import { SponsorCard } from "./SponsorCard";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { supabase } from "@/integrations/supabase/client";
import { useQuery } from "@tanstack/react-query";
import { C1_THEMES } from "@/features/dashboards/c1/themes";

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
  // Fetch active sponsors
  const { data: sponsors } = useQuery({
    queryKey: ['active-sponsors'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('advertisements')
        .select('*')
        .eq('is_active', true)
        .eq('status', 'active')
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return data || [];
    }
  });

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

  // Detect if data is in Thesys format (single object OR array of components)
  const isThesysFormat = useMemo(() => {
    if (!reportData) return false;
    
    // Single component object
    if (typeof reportData === "object" && 
        !Array.isArray(reportData) &&
        "component" in reportData) {
      return true;
    }
    
    // Array of components
    if (Array.isArray(reportData) && 
        reportData.length > 0 &&
        typeof reportData[0] === "object" &&
        reportData[0] !== null &&
        "component" in reportData[0]) {
      return true;
    }
    
    return false;
  }, [reportData]);

  // Detect if data is in Comparison report format
  const isComparisonFormat = useMemo(() => {
    if (!reportData) return false;
    if (Array.isArray(reportData)) return false; // Arrays are Thesys format
    
    return typeof reportData === "object" && 
           ("sections" in reportData || "reportTitle" in reportData) &&
           !("component" in reportData) &&
           (Array.isArray((reportData as any).sections) || 
            typeof (reportData as any).reportTitle === "string");
  }, [reportData]);

  console.log('PreviewTab rendering with data:', displayData, { isComparisonFormat, isThesysFormat });

  // Prepare data for ThesysRenderer - pass array directly or wrapped object
  const thesysData = useMemo(() => {
    if (Array.isArray(reportData)) {
      return reportData; // Pass array directly, ThesysRenderer will normalize
    }
    return displayData;
  }, [reportData, displayData]);

  return (
    <ReportThemeProvider theme={C1_THEMES.default}>
      <div className="space-y-6">
        {isComparisonFormat ? (
          <ComparisonReportRenderer data={reportData as any} />
        ) : isThesysFormat ? (
          <ThesysRenderer data={thesysData} />
        ) : (
          <ThesysRenderer data={displayData} />
        )}
        
        {sponsors && sponsors.length > 0 && (
          <div className="mt-8 space-y-4">
            <h3 className="text-lg font-semibold text-muted-foreground">Sponsored Content</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {sponsors.map((sponsor) => (
                <SponsorCard
                  key={sponsor.id}
                  title={sponsor.title}
                  description={sponsor.description || undefined}
                  imageUrl={sponsor.image_url || undefined}
                  linkUrl={sponsor.link_url || undefined}
                  placement={sponsor.placement || undefined}
                />
              ))}
            </div>
          </div>
        )}
      </div>
    </ReportThemeProvider>
  );
}
