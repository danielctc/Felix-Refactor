import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";
import { Loader2 } from "lucide-react";

const REPORT_TYPES = [
  "technology",
  "practice",
  "practice-agile",
  "practice-devops",
  "practice-security",
  "practice-cloud",
  "practice-data",
  "comparison",
  "vendor",
];

export default function GeneratePlaceholderImages() {
  const [generating, setGenerating] = useState<string[]>([]);

  const generateAll = async () => {
    setGenerating([...REPORT_TYPES]);
    
    for (const reportType of REPORT_TYPES) {
      try {
        const { error } = await supabase.functions.invoke(
          "generate-report-type-images",
          {
            body: { reportType },
          }
        );

        if (error) throw error;

        toast({
          title: "Success",
          description: `Generated image for ${reportType}`,
        });
      } catch (error) {
        toast({
          title: "Error",
          description: `Failed to generate ${reportType}: ${error instanceof Error ? error.message : "Unknown error"}`,
          variant: "destructive",
        });
      } finally {
        setGenerating((prev) => prev.filter((t) => t !== reportType));
      }
    }
  };

  const generateSingle = async (reportType: string) => {
    setGenerating((prev) => [...prev, reportType]);

    try {
      const { error } = await supabase.functions.invoke(
        "generate-report-type-images",
        {
          body: { reportType },
        }
      );

      if (error) throw error;

      toast({
        title: "Success",
        description: `Generated image for ${reportType}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to generate ${reportType}: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setGenerating((prev) => prev.filter((t) => t !== reportType));
    }
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Generate Placeholder Images"
        description="Generate AI placeholder images for all report types"
        actions={
          <Button
            onClick={generateAll}
            disabled={generating.length > 0}
          >
            {generating.length > 0 ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Generating...
              </>
            ) : (
              "Generate All"
            )}
          </Button>
        }
      >
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {REPORT_TYPES.map((reportType) => (
            <Card key={reportType}>
              <CardHeader>
                <CardTitle className="capitalize text-base">
                  {reportType.replace(/-/g, " ")}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Button
                  onClick={() => generateSingle(reportType)}
                  disabled={generating.includes(reportType)}
                  variant="outline"
                  className="w-full"
                >
                  {generating.includes(reportType) ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    "Generate"
                  )}
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
