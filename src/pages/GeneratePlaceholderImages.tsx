import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "@/components/ui/use-toast";
import { Loader2, Upload, Image as ImageIcon } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useReportTypeAssets } from "@/features/report-types/hooks";
import { formatDistanceToNow } from "date-fns";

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
  const { data: assets, refetch } = useReportTypeAssets();

  const UPLOAD_RULES = {
    maxSizeBytes: 5 * 1024 * 1024, // 5MB
    allowedFormats: ['image/png', 'image/jpeg', 'image/webp'],
    minWidth: 800,
    minHeight: 450,
    recommendedAspectRatio: 16/9,
    aspectRatioTolerance: 0.1
  };

  const validateImage = async (file: File): Promise<string | null> => {
    // Check file size
    if (file.size > UPLOAD_RULES.maxSizeBytes) {
      return `File size must be under ${UPLOAD_RULES.maxSizeBytes / (1024 * 1024)}MB`;
    }

    // Check MIME type
    if (!UPLOAD_RULES.allowedFormats.includes(file.type)) {
      return `File format must be PNG, JPEG, or WebP`;
    }

    // Check dimensions
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        if (img.width < UPLOAD_RULES.minWidth || img.height < UPLOAD_RULES.minHeight) {
          resolve(`Image must be at least ${UPLOAD_RULES.minWidth}x${UPLOAD_RULES.minHeight}px`);
          return;
        }

        const aspectRatio = img.width / img.height;
        const idealRatio = UPLOAD_RULES.recommendedAspectRatio;
        const diff = Math.abs(aspectRatio - idealRatio) / idealRatio;
        
        if (diff > UPLOAD_RULES.aspectRatioTolerance) {
          resolve(`Image aspect ratio should be close to 16:9 (recommended: 1536x864 or 1920x1080)`);
          return;
        }

        resolve(null);
      };
      img.onerror = () => resolve('Failed to load image');
      img.src = URL.createObjectURL(file);
    });
  };

  const handleFileUpload = async (reportType: string, file: File) => {
    setUploading((prev) => [...prev, reportType]);

    try {
      // Validate image first
      const validationError = await validateImage(file);
      if (validationError) {
        toast({
          title: "Validation Error",
          description: validationError,
          variant: "destructive",
        });
        return;
      }

      console.log(`Uploading ${file.name} (${(file.size / 1024).toFixed(2)}KB) to storage...`);

      // Upload to Supabase Storage
      const fileName = `report-types/${reportType}-${Date.now()}.${file.name.split('.').pop()}`;
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from("app-assets")
        .upload(fileName, file, {
          contentType: file.type,
          upsert: true,
        });

      if (uploadError) {
        console.error('Storage upload error:', uploadError);
        throw uploadError;
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from("app-assets")
        .getPublicUrl(fileName);

      console.log(`Image uploaded, updating database with URL: ${publicUrl}`);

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

      if (dbError) {
        console.error('Database update error:', dbError);
        throw dbError;
      }

      toast({
        title: "Success",
        description: `Uploaded image for ${reportType} (${(file.size / 1024).toFixed(2)}KB)`,
      });

      // Refresh assets to show new image
      refetch();
    } catch (error) {
      console.error('Upload error:', error);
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
      console.log(`Generating image for ${reportType}...`);
      
      const { data, error } = await supabase.functions.invoke(
        "generate-report-type-images",
        {
          body: { reportType },
        }
      );

      if (error) {
        console.error('Edge function error:', error);
        throw error;
      }

      if (data?.error) {
        console.error('AI generation error:', data.error);
        throw new Error(data.error);
      }

      console.log('Generation successful:', data);

      toast({
        title: "Success",
        description: `Generated image for ${reportType}`,
      });

      // Refresh assets to show new image
      refetch();
    } catch (error) {
      console.error('Generation error:', error);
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
          {REPORT_TYPES.map((reportType) => {
            const asset = assets?.find((a) => a.report_type === reportType);
            
            return (
              <Card key={reportType}>
                <CardHeader>
                  <CardTitle className="capitalize text-base">
                    {reportType.replace(/-/g, " ")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Image Preview */}
                  <div className="aspect-video bg-muted rounded-lg overflow-hidden border border-border">
                    {asset?.image_url ? (
                      <div className="relative w-full h-full group">
                        <img
                          src={asset.image_url}
                          alt={`${reportType} preview`}
                          className="w-full h-full object-cover"
                        />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                          <p className="text-white text-xs text-center px-4">
                            Updated {formatDistanceToNow(new Date(asset.updated_at), { addSuffix: true })}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <div className="w-full h-full flex flex-col items-center justify-center text-muted-foreground">
                        <ImageIcon className="h-12 w-12 mb-2 opacity-20" />
                        <p className="text-xs">No image yet</p>
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="space-y-2">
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
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      </DashboardPage>
    </DashboardLayout>
  );
}
