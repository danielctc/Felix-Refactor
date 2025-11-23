import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";
import { useRequireAdmin } from "@/hooks/useRequireAdmin";

const AVAILABLE_FONTS = [
  { name: "Inter", category: "sans" },
  { name: "Sora", category: "sans" },
  { name: "Playfair Display", category: "heading" },
  { name: "Montserrat", category: "sans" },
  { name: "Open Sans", category: "sans" },
  { name: "Roboto", category: "sans" },
  { name: "Lato", category: "sans" },
  { name: "Poppins", category: "sans" },
  { name: "Merriweather", category: "heading" },
  { name: "Raleway", category: "sans" },
  { name: "Ubuntu", category: "sans" },
  { name: "Fira Code", category: "mono" },
  { name: "JetBrains Mono", category: "mono" },
  { name: "Source Code Pro", category: "mono" },
];

export default function AdminTypography() {
  useRequireAdmin();
  const queryClient = useQueryClient();
  const [fontSans, setFontSans] = useState("");
  const [fontHeading, setFontHeading] = useState("");
  const [fontMono, setFontMono] = useState("");

  const { data: typography, isLoading } = useQuery({
    queryKey: ['design-system-typography'],
    queryFn: async () => {
      const { data } = await supabase
        .from('design_system')
        .select('tokens')
        .eq('name', 'global-typography')
        .maybeSingle();
      
      if (data?.tokens) {
        const tokens = data.tokens as any;
        setFontSans(tokens.fontSans || "Inter");
        setFontHeading(tokens.fontHeading || "Sora");
        setFontMono(tokens.fontMono || "Fira Code");
        return tokens;
      }
      return null;
    },
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      const tokens = {
        fontSans,
        fontHeading,
        fontMono,
      };

      const { data: existing } = await supabase
        .from('design_system')
        .select('id')
        .eq('name', 'global-typography')
        .maybeSingle();

      if (existing) {
        const { error } = await supabase
          .from('design_system')
          .update({ tokens })
          .eq('name', 'global-typography');
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('design_system')
          .insert({ name: 'global-typography', tokens });
        if (error) throw error;
      }
    },
    onSuccess: () => {
      toast.success("Typography settings saved");
      queryClient.invalidateQueries({ queryKey: ['design-system-typography'] });
    },
    onError: (error: any) => {
      toast.error(error.message || "Failed to save typography settings");
    },
  });

  if (isLoading) {
    return (
      <DashboardLayout>
        <DashboardPage title="Typography Settings">
          <div className="text-center py-12">Loading...</div>
        </DashboardPage>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <DashboardPage
        title="Typography Settings"
        description="Configure global fonts for the entire application"
        breadcrumbs={[
          { label: "Admin", href: "/admin" },
          { label: "Typography" },
        ]}
      >
        <Card>
          <CardHeader>
            <CardTitle>Global Font Configuration</CardTitle>
            <CardDescription>
              Changes will apply across all pages, reports, and UI components
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2">
              <Label htmlFor="font-sans">Body Font (Sans-serif)</Label>
              <Select value={fontSans} onValueChange={setFontSans}>
                <SelectTrigger id="font-sans">
                  <SelectValue placeholder="Select body font" />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_FONTS.filter(f => f.category === "sans").map((font) => (
                    <SelectItem key={font.name} value={font.name} style={{ fontFamily: font.name }}>
                      {font.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground" style={{ fontFamily: fontSans }}>
                The quick brown fox jumps over the lazy dog
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="font-heading">Heading Font</Label>
              <Select value={fontHeading} onValueChange={setFontHeading}>
                <SelectTrigger id="font-heading">
                  <SelectValue placeholder="Select heading font" />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_FONTS.filter(f => f.category === "sans" || f.category === "heading").map((font) => (
                    <SelectItem key={font.name} value={font.name} style={{ fontFamily: font.name }}>
                      {font.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-xl font-bold text-muted-foreground" style={{ fontFamily: fontHeading }}>
                Sample Heading Text
              </p>
            </div>

            <div className="space-y-2">
              <Label htmlFor="font-mono">Monospace Font (Code)</Label>
              <Select value={fontMono} onValueChange={setFontMono}>
                <SelectTrigger id="font-mono">
                  <SelectValue placeholder="Select monospace font" />
                </SelectTrigger>
                <SelectContent>
                  {AVAILABLE_FONTS.filter(f => f.category === "mono").map((font) => (
                    <SelectItem key={font.name} value={font.name} style={{ fontFamily: font.name }}>
                      {font.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <p className="text-sm text-muted-foreground font-mono" style={{ fontFamily: fontMono }}>
                const example = "monospace code";
              </p>
            </div>

            <Button 
              onClick={() => saveMutation.mutate()}
              disabled={saveMutation.isPending}
            >
              {saveMutation.isPending ? "Saving..." : "Save Typography Settings"}
            </Button>
          </CardContent>
        </Card>
      </DashboardPage>
    </DashboardLayout>
  );
}
