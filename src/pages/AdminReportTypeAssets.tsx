import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useReportTypeAssets, useGenerateReportTypeImage } from "@/features/report-types/hooks";
import { Loader2, Image as ImageIcon, RefreshCw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { toast } from "@/components/ui/use-toast";

export default function AdminReportTypeAssets() {
  const { data: assets, isLoading, refetch } = useReportTypeAssets();
  const generateImage = useGenerateReportTypeImage();
  const [generatingType, setGeneratingType] = useState<string | null>(null);

  const handleGenerate = async (reportType: string) => {
    setGeneratingType(reportType);
    try {
      await generateImage.mutateAsync(reportType);
      toast({
        title: "Success",
        description: `Generated image for ${reportType}`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: error instanceof Error ? error.message : "Failed to generate image",
        variant: "destructive",
      });
    } finally {
      setGeneratingType(null);
    }
  };

  return (
    <DashboardLayout>
      <div className="container mx-auto py-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Report Type Assets</h1>
            <p className="text-muted-foreground mt-2">
              Manage visual assets for each report type
            </p>
          </div>
          <Button onClick={() => refetch()} variant="outline">
            <RefreshCw className="mr-2 h-4 w-4" />
            Refresh
          </Button>
        </div>

        {isLoading ? (
          <Card>
            <CardContent className="py-12">
              <div className="flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              </div>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
            {assets?.map((asset) => (
              <Card key={asset.id}>
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div>
                      <CardTitle className="capitalize">
                        {asset.report_type.replace(/-/g, " ")}
                      </CardTitle>
                      <CardDescription className="mt-1">
                        {asset.description}
                      </CardDescription>
                    </div>
                    {asset.image_url && (
                      <Badge variant="secondary">
                        <ImageIcon className="mr-1 h-3 w-3" />
                        Image
                      </Badge>
                    )}
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Image Preview */}
                  {asset.image_url ? (
                    <div className="relative aspect-video overflow-hidden rounded-lg border">
                      <img
                        src={asset.image_url}
                        alt={asset.report_type}
                        className="h-full w-full object-cover"
                      />
                    </div>
                  ) : (
                    <div className="relative aspect-video overflow-hidden rounded-lg border bg-muted flex items-center justify-center">
                      <ImageIcon className="h-12 w-12 text-muted-foreground" />
                    </div>
                  )}

                  {/* Actions */}
                  <Button
                    onClick={() => handleGenerate(asset.report_type)}
                    disabled={generatingType === asset.report_type}
                    className="w-full"
                    variant={asset.image_url ? "outline" : "default"}
                  >
                    {generatingType === asset.report_type ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Generating...
                      </>
                    ) : (
                      <>
                        <ImageIcon className="mr-2 h-4 w-4" />
                        {asset.image_url ? "Regenerate" : "Generate"} Image
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
