import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";
import { Loader2, Upload } from "lucide-react";
import { Input } from "@/components/ui/input";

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
  const [uploading, setUploading] = useState<string[]>([]);

  const handleFileUpload = async (reportType: string, file: File) => {
    setUploading((prev) => [...prev, reportType]);

    try {
      // Upload to Supabase Storage
      const fileName = `report-types/${reportType}-${Date.now()}.${file.name.split('.').pop()}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("app-assets")
        .upload(fileName, file, {
          contentType: file.type,
          upsert: true,
        });

      if (uploadError) throw uploadError;

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("app-assets")
        .getPublicUrl(fileName);

      // Update database
      const { error: dbError } = await supabase
        .from("report_type_assets")
        .upsert({
          report_type: reportType,
          image_url: publicUrl,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'report_type'
        });

      if (dbError) throw dbError;

      toast({
        title: "Success",
        description: `Uploaded image for ${reportType}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: `Failed to upload ${reportType}: ${error instanceof Error ? error.message : "Unknown error"}`,
        variant: "destructive",
      });
    } finally {
      setUploading((prev) => prev.filter((t) => t !== reportType));
    }
  };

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
              <CardContent className="space-y-2">
                <Button
                  onClick={() => generateSingle(reportType)}
                  disabled={generating.includes(reportType) || uploading.includes(reportType)}
                  variant="outline"
                  className="w-full"
                >
                  {generating.includes(reportType) ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Generating...
                    </>
                  ) : (
                    "Generate with AI"
                  )}
                </Button>
                
                <div className="relative">
                  <Input
                    id={`upload-${reportType}`}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleFileUpload(reportType, file);
                    }}
                    disabled={generating.includes(reportType) || uploading.includes(reportType)}
                  />
                  <Button
                    variant="secondary"
                    className="w-full"
                    onClick={() => document.getElementById(`upload-${reportType}`)?.click()}
                    disabled={generating.includes(reportType) || uploading.includes(reportType)}
                  >
                    {uploading.includes(reportType) ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Uploading...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" />
                        Upload Image
                      </>
                    )}
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
