import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { toast } from "sonner";

export default function ReportTypography() {
  const queryClient = useQueryClient();
  const [headingFont, setHeadingFont] = useState("");
  const [bodyFont, setBodyFont] = useState("");
  const [headingUrl, setHeadingUrl] = useState("");
  const [bodyUrl, setBodyUrl] = useState("");

  const { data: theme } = useQuery({
    queryKey: ["report-theme"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("report_themes")
        .select("*")
        .eq("is_active", true)
        .single();
      
      if (error) throw error;
      return data;
    },
  });

  const updateThemeMutation = useMutation({
    mutationFn: async (fonts: any) => {
      if (!theme) throw new Error("No active theme found");
      
      const currentConfig = typeof theme.theme_config === 'object' && theme.theme_config !== null 
        ? theme.theme_config as Record<string, any>
        : {};
      
      const updatedConfig = {
        ...currentConfig,
        fonts: fonts
      };

      const { error } = await supabase
        .from("report_themes")
        .update({ theme_config: updatedConfig })
        .eq("id", theme.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["report-theme"] });
      toast.success("Report fonts updated");
    },
    onError: (error) => {
      toast.error("Failed to update fonts: " + error.message);
    },
  });

  const handleSave = () => {
    updateThemeMutation.mutate({
      heading: {
        family: headingFont,
        url: headingUrl
      },
      body: {
        family: bodyFont,
        url: bodyUrl
      }
    });
  };

  return (
    <div className="container max-w-4xl py-8">
      <Card>
        <CardHeader>
          <CardTitle>Report Typography</CardTitle>
          <CardDescription>
            Configure fonts specifically for reports (won't affect the rest of the app)
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-4">
            <div>
              <Label htmlFor="heading-font">Report Heading Font Family</Label>
              <Input
                id="heading-font"
                placeholder="e.g., 'Playfair Display', serif"
                value={headingFont}
                onChange={(e) => setHeadingFont(e.target.value)}
              />
            </div>
            
            <div>
              <Label htmlFor="heading-url">Google Fonts URL for Headings</Label>
              <Input
                id="heading-url"
                placeholder="https://fonts.googleapis.com/css2?family=..."
                value={headingUrl}
                onChange={(e) => setHeadingUrl(e.target.value)}
              />
            </div>
          </div>

          <div className="space-y-4">
            <div>
              <Label htmlFor="body-font">Report Body Font Family</Label>
              <Input
                id="body-font"
                placeholder="e.g., 'Inter', sans-serif"
                value={bodyFont}
                onChange={(e) => setBodyFont(e.target.value)}
              />
            </div>
            
            <div>
              <Label htmlFor="body-url">Google Fonts URL for Body</Label>
              <Input
                id="body-url"
                placeholder="https://fonts.googleapis.com/css2?family=..."
                value={bodyUrl}
                onChange={(e) => setBodyUrl(e.target.value)}
              />
            </div>
          </div>

          <Button onClick={handleSave} disabled={updateThemeMutation.isPending}>
            Save Report Fonts
          </Button>

          {theme?.theme_config && typeof theme.theme_config === 'object' && (theme.theme_config as any).fonts && (
            <div className="mt-8 p-4 bg-muted rounded-lg">
              <h3 className="font-semibold mb-2">Current Report Fonts:</h3>
              <p className="text-sm">Heading: {(theme.theme_config as any).fonts.heading?.family || "Not set"}</p>
              <p className="text-sm">Body: {(theme.theme_config as any).fonts.body?.family || "Not set"}</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
