import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { ReportThemeProvider, useReportTheme } from "@/features/report-themes/ReportThemeProvider";
import { Save, RotateCcw, RefreshCw, Monitor, Tablet, Smartphone } from "lucide-react";
import { useState, useMemo } from "react";
import { ThesysRenderer } from "@/components/report-studio/ThesysRenderer";
import { generateSampleReport, type ReportType } from "@/features/report-themes/sample-content";
import { cn } from "@/lib/utils";
import { debounce } from "lodash";
import { supabase } from "@/integrations/supabase/client";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { toast } from "@/hooks/use-toast";

function ThemeControls() {
  const { theme, saving, hasChanges, updateThemeConfig, saveTheme, resetToDefaults } = useReportTheme();
  const [activeTab, setActiveTab] = useState("executive-summary");
  const [previewReportType, setPreviewReportType] = useState<ReportType>("technology");
  const [previewDevice, setPreviewDevice] = useState<'mobile' | 'tablet' | 'desktop'>('desktop');
  const queryClient = useQueryClient();

  const toggleThemeMutation = useMutation({
    mutationFn: async (isActive: boolean) => {
      const { error } = await supabase
        .from('report_themes')
        .update({ is_active: isActive })
        .eq('id', theme?.id);
      
      if (error) throw error;
    },
    onSuccess: (_, isActive) => {
      queryClient.invalidateQueries({ queryKey: ['report-theme'] });
      toast({
        title: "Theme Status Updated",
        description: `Oxford theme is now ${isActive ? 'active' : 'inactive'}.`,
      });
    },
    onError: (error) => {
      toast({
        title: "Error",
        description: "Failed to update theme status.",
        variant: "destructive",
      });
      console.error("Error updating theme status:", error);
    },
  });

  // Generate sample content based on selected report type
  const sampleContent = useMemo(() => {
    const sample = generateSampleReport(previewReportType);
    return {
      component: {
        component: "Layout",
        props: {
          sections: [
            {
              component: "Header",
              props: {
                title: sample.title,
                subtitle: sample.executiveSummary.intro
              }
            },
            ...sample.sections
          ]
        }
      }
    };
  }, [previewReportType]);

  // Debounced theme update for live preview
  const debouncedUpdate = useMemo(
    () => debounce((newConfig) => {
      // No-op if no theme yet
    }, 150),
    []
  );

  if (!theme) {
    return <div className="p-8">Loading theme...</div>;
  }

  const config = theme.theme_config;

  const updateExecutiveSummary = (section: keyof typeof config.executiveSummary, key: string, value: any) => {
    const newConfig = {
      ...config,
      executiveSummary: {
        ...config.executiveSummary,
        [section]: {
          ...config.executiveSummary[section],
          [key]: value,
        },
      },
    };
    updateThemeConfig({ executiveSummary: newConfig.executiveSummary });
  };

  const updateCanvas = (key: string, value: any) => {
    let newCanvas;
    if (key.includes('.')) {
      const [parent, child] = key.split('.');
      newCanvas = {
        ...config.reportCanvas,
        [parent]: {
          ...(config.reportCanvas as any)[parent],
          [child]: value,
        },
      };
    } else {
      newCanvas = {
        ...config.reportCanvas,
        [key]: value,
      };
    }
    updateThemeConfig({ reportCanvas: newCanvas });
  };

  const updateSection = (key: string, value: any) => {
    updateThemeConfig({ reportSection: { ...config.reportSection, [key]: value } });
  };

  const updateProse = (key: string, value: any) => {
    updateThemeConfig({ reportProse: { ...config.reportProse, [key]: value } });
  };

  const updateTypography = (section: 'sectionHeading' | 'bodyText', key: string, value: any) => {
    updateThemeConfig({
      typography: {
        ...config.typography,
        [section]: {
          ...config.typography[section],
          [key]: value,
        },
      },
    });
  };

  const updateSpacing = (key: string, value: any) => {
    updateThemeConfig({ spacing: { ...config.spacing, [key]: value } });
  };

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Theme Status Toggle */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>Oxford Theme Status</CardTitle>
              <CardDescription>Enable or disable the Oxford report theme</CardDescription>
            </div>
            <div className="flex items-center gap-4">
              <Badge variant={theme.is_active ? "default" : "secondary"}>
                {theme.is_active ? "Active" : "Inactive"}
              </Badge>
              <Switch
                checked={theme.is_active || false}
                onCheckedChange={(checked) => toggleThemeMutation.mutate(checked)}
                disabled={toggleThemeMutation.isPending}
              />
            </div>
          </div>
        </CardHeader>
      </Card>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Oxford Reports Theme</h1>
          <p className="text-muted-foreground">Customize the appearance of all reports</p>
        </div>
        <div className="flex gap-2">
          <Button
            variant="outline"
            onClick={resetToDefaults}
            disabled={!hasChanges || saving}
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            Reset
          </Button>
          <Button
            onClick={saveTheme}
            disabled={!hasChanges || saving}
          >
            <Save className="w-4 h-4 mr-2" />
            {saving ? "Saving..." : "Save Changes"}
          </Button>
        </div>
      </div>

      {hasChanges && (
        <div className="bg-amber-500/10 border border-amber-500/20 rounded-lg p-4">
          <p className="text-sm text-amber-600 dark:text-amber-400">
            You have unsaved changes. Click "Save Changes" to apply them.
          </p>
        </div>
      )}

      {/* Split-screen layout: Controls left, Preview right */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Controls */}
        <div className="space-y-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid grid-cols-5 w-full">
          <TabsTrigger value="executive-summary">Executive Summary</TabsTrigger>
          <TabsTrigger value="canvas">Report Canvas</TabsTrigger>
          <TabsTrigger value="sections">Sections & Prose</TabsTrigger>
          <TabsTrigger value="typography">Typography</TabsTrigger>
          <TabsTrigger value="spacing">Spacing</TabsTrigger>
        </TabsList>

        <TabsContent value="executive-summary" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Executive Summary Styling</CardTitle>
              <CardDescription>Customize the executive summary appearance and length</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold">Heading Styles</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Font Size</Label>
                    <Input
                      value={config.executiveSummary.heading.fontSize}
                      onChange={(e) => updateExecutiveSummary('heading', 'fontSize', e.target.value)}
                      placeholder="0.75rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Font Weight</Label>
                    <Input
                      value={config.executiveSummary.heading.fontWeight}
                      onChange={(e) => updateExecutiveSummary('heading', 'fontWeight', e.target.value)}
                      placeholder="600"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <Input
                      value={config.executiveSummary.heading.color}
                      onChange={(e) => updateExecutiveSummary('heading', 'color', e.target.value)}
                      placeholder="hsl(var(--primary) / 0.8)"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Letter Spacing</Label>
                    <Input
                      value={config.executiveSummary.heading.letterSpacing}
                      onChange={(e) => updateExecutiveSummary('heading', 'letterSpacing', e.target.value)}
                      placeholder="0.2em"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Intro Text Styles</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Font Size</Label>
                    <Input
                      value={config.executiveSummary.intro.fontSize}
                      onChange={(e) => updateExecutiveSummary('intro', 'fontSize', e.target.value)}
                      placeholder="1rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Line Height</Label>
                    <Input
                      value={config.executiveSummary.intro.lineHeight}
                      onChange={(e) => updateExecutiveSummary('intro', 'lineHeight', e.target.value)}
                      placeholder="1.75"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Color</Label>
                    <Input
                      value={config.executiveSummary.intro.color}
                      onChange={(e) => updateExecutiveSummary('intro', 'color', e.target.value)}
                      placeholder="hsl(var(--foreground) / 0.9)"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Length (characters): {config.executiveSummary.intro.maxLength}</Label>
                    <Slider
                      value={[config.executiveSummary.intro.maxLength || 200]}
                      onValueChange={([value]) => updateExecutiveSummary('intro', 'maxLength', value)}
                      min={100}
                      max={500}
                      step={10}
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Container Styles</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Padding</Label>
                    <Input
                      value={config.executiveSummary.container.padding}
                      onChange={(e) => updateExecutiveSummary('container', 'padding', e.target.value)}
                      placeholder="1.5rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Border Radius</Label>
                    <Input
                      value={config.executiveSummary.container.borderRadius}
                      onChange={(e) => updateExecutiveSummary('container', 'borderRadius', e.target.value)}
                      placeholder="24px"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Background Color</Label>
                    <Input
                      value={config.executiveSummary.container.backgroundColor}
                      onChange={(e) => updateExecutiveSummary('container', 'backgroundColor', e.target.value)}
                      placeholder="hsl(var(--background) / 0.8)"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Border Color</Label>
                    <Input
                      value={config.executiveSummary.container.borderColor}
                      onChange={(e) => updateExecutiveSummary('container', 'borderColor', e.target.value)}
                      placeholder="hsl(var(--border) / 0.4)"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="canvas" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report Canvas</CardTitle>
              <CardDescription>Customize the overall report container</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-2">
                  <Label>Max Width</Label>
                  <Input
                    value={config.reportCanvas.maxWidth}
                    onChange={(e) => updateCanvas('maxWidth', e.target.value)}
                    placeholder="72rem"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Border Radius</Label>
                  <Input
                    value={config.reportCanvas.borderRadius}
                    onChange={(e) => updateCanvas('borderRadius', e.target.value)}
                    placeholder="32px"
                  />
                </div>
                <div className="space-y-2 md:col-span-2">
                  <Label>Background Color</Label>
                  <Input
                    value={config.reportCanvas.backgroundColor}
                    onChange={(e) => updateCanvas('backgroundColor', e.target.value)}
                    placeholder="#1a1a1a"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Responsive Padding</h3>
                <div className="grid gap-4">
                  <div className="space-y-2">
                    <Label>Mobile</Label>
                    <Input
                      value={config.reportCanvas.padding.mobile}
                      onChange={(e) => updateCanvas('padding.mobile', e.target.value)}
                      placeholder="1rem 1.5rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Tablet</Label>
                    <Input
                      value={config.reportCanvas.padding.tablet}
                      onChange={(e) => updateCanvas('padding.tablet', e.target.value)}
                      placeholder="2rem 2.5rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Desktop</Label>
                    <Input
                      value={config.reportCanvas.padding.desktop}
                      onChange={(e) => updateCanvas('padding.desktop', e.target.value)}
                      placeholder="2.5rem 3.5rem"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sections" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Report Sections</CardTitle>
              <CardDescription>Customize section and prose block styling</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold">Section Styles</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Border Radius</Label>
                    <Input
                      value={config.reportSection.borderRadius}
                      onChange={(e) => updateSection('borderRadius', e.target.value)}
                      placeholder="32px"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Padding</Label>
                    <Input
                      value={config.reportSection.padding}
                      onChange={(e) => updateSection('padding', e.target.value)}
                      placeholder="1.5rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Gap</Label>
                    <Input
                      value={config.reportSection.gap}
                      onChange={(e) => updateSection('gap', e.target.value)}
                      placeholder="1rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Background Color</Label>
                    <Input
                      value={config.reportSection.backgroundColor}
                      onChange={(e) => updateSection('backgroundColor', e.target.value)}
                      placeholder="hsl(var(--background) / 0.7)"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Border Color</Label>
                    <Input
                      value={config.reportSection.borderColor}
                      onChange={(e) => updateSection('borderColor', e.target.value)}
                      placeholder="hsl(var(--border) / 0.4)"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Prose Styles</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Border Radius</Label>
                    <Input
                      value={config.reportProse.borderRadius}
                      onChange={(e) => updateProse('borderRadius', e.target.value)}
                      placeholder="32px"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Padding</Label>
                    <Input
                      value={config.reportProse.padding}
                      onChange={(e) => updateProse('padding', e.target.value)}
                      placeholder="1.5rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Gap</Label>
                    <Input
                      value={config.reportProse.gap}
                      onChange={(e) => updateProse('gap', e.target.value)}
                      placeholder="1rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Background Color</Label>
                    <Input
                      value={config.reportProse.backgroundColor}
                      onChange={(e) => updateProse('backgroundColor', e.target.value)}
                      placeholder="hsl(var(--background) / 0.7)"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="typography" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Typography</CardTitle>
              <CardDescription>Customize text styles throughout reports</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <h3 className="font-semibold">Section Headings</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Font Size</Label>
                    <Input
                      value={config.typography.sectionHeading.fontSize}
                      onChange={(e) => updateTypography('sectionHeading', 'fontSize', e.target.value)}
                      placeholder="1.25rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Font Weight</Label>
                    <Input
                      value={config.typography.sectionHeading.fontWeight}
                      onChange={(e) => updateTypography('sectionHeading', 'fontWeight', e.target.value)}
                      placeholder="600"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-4">
                <h3 className="font-semibold">Body Text</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label>Font Size</Label>
                    <Input
                      value={config.typography.bodyText.fontSize}
                      onChange={(e) => updateTypography('bodyText', 'fontSize', e.target.value)}
                      placeholder="1rem"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Line Height</Label>
                    <Input
                      value={config.typography.bodyText.lineHeight}
                      onChange={(e) => updateTypography('bodyText', 'lineHeight', e.target.value)}
                      placeholder="1.75"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="spacing" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Spacing & Layout</CardTitle>
              <CardDescription>Customize spacing between elements</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Section Gap (spacing between sections)</Label>
                <Input
                  value={config.spacing.sectionGap}
                  onChange={(e) => updateSpacing('sectionGap', e.target.value)}
                  placeholder="3rem"
                />
              </div>
            </CardContent>
          </Card>
        </TabsContent>
          </Tabs>
        </div>

        {/* Right: Live Preview (Sticky) */}
        <div className="lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]">
          <Card className="h-full overflow-auto">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-4">
              <div className="space-y-1">
                <CardTitle>Live Preview</CardTitle>
                <CardDescription>See changes in real-time</CardDescription>
              </div>
              <div className="flex gap-2">
                <Select 
                  value={previewReportType} 
                  onValueChange={(value) => setPreviewReportType(value as ReportType)}
                >
                  <SelectTrigger className="w-[140px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="technology">Technology</SelectItem>
                    <SelectItem value="vendor">Vendor</SelectItem>
                    <SelectItem value="practice">Practice</SelectItem>
                    <SelectItem value="comparison">Comparison</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardHeader>
            
            <CardContent className="space-y-4">
              {/* Device Mode Selector */}
              <div className="flex gap-2 pb-4 border-b">
                <Button
                  variant={previewDevice === 'mobile' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPreviewDevice('mobile')}
                >
                  <Smartphone className="w-4 h-4 mr-2" />
                  Mobile
                </Button>
                <Button
                  variant={previewDevice === 'tablet' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPreviewDevice('tablet')}
                >
                  <Tablet className="w-4 h-4 mr-2" />
                  Tablet
                </Button>
                <Button
                  variant={previewDevice === 'desktop' ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setPreviewDevice('desktop')}
                >
                  <Monitor className="w-4 h-4 mr-2" />
                  Desktop
                </Button>
              </div>

              {/* Preview Container with device-specific sizing */}
              <div
                className={cn(
                  "transition-all duration-300 mx-auto",
                  previewDevice === 'mobile' && "max-w-[375px]",
                  previewDevice === 'tablet' && "max-w-[768px]",
                  previewDevice === 'desktop' && "max-w-full"
                )}
                style={{
                  '--exec-summary-heading-size': theme.theme_config.executiveSummary.heading.fontSize,
                  '--exec-summary-heading-weight': theme.theme_config.executiveSummary.heading.fontWeight,
                  '--exec-summary-heading-color': theme.theme_config.executiveSummary.heading.color,
                  '--exec-summary-heading-spacing': theme.theme_config.executiveSummary.heading.letterSpacing,
                  '--exec-summary-heading-transform': theme.theme_config.executiveSummary.heading.textTransform,
                  '--exec-summary-intro-size': theme.theme_config.executiveSummary.intro.fontSize,
                  '--exec-summary-intro-weight': theme.theme_config.executiveSummary.intro.fontWeight,
                  '--exec-summary-intro-color': theme.theme_config.executiveSummary.intro.color,
                  '--exec-summary-intro-line-height': theme.theme_config.executiveSummary.intro.lineHeight,
                  '--exec-summary-intro-max-length': theme.theme_config.executiveSummary.intro.maxLength,
                  '--exec-summary-container-padding': theme.theme_config.executiveSummary.container.padding,
                  '--exec-summary-container-radius': theme.theme_config.executiveSummary.container.borderRadius,
                  '--exec-summary-container-bg': theme.theme_config.executiveSummary.container.backgroundColor,
                  '--report-canvas-max-width': theme.theme_config.reportCanvas.maxWidth,
                  '--report-canvas-radius': theme.theme_config.reportCanvas.borderRadius,
                  '--report-canvas-bg': theme.theme_config.reportCanvas.backgroundColor,
                  '--report-canvas-padding-mobile': theme.theme_config.reportCanvas.padding.mobile,
                  '--report-canvas-padding-tablet': theme.theme_config.reportCanvas.padding.tablet,
                  '--report-canvas-padding-desktop': theme.theme_config.reportCanvas.padding.desktop,
                  '--report-section-radius': theme.theme_config.reportSection.borderRadius,
                  '--report-section-bg': theme.theme_config.reportSection.backgroundColor,
                  '--report-section-padding': theme.theme_config.reportSection.padding,
                  '--report-section-gap': theme.theme_config.reportSection.gap,
                  '--report-section-border': theme.theme_config.reportSection.borderColor,
                  '--report-prose-radius': theme.theme_config.reportProse.borderRadius,
                  '--report-prose-bg': theme.theme_config.reportProse.backgroundColor,
                  '--report-prose-padding': theme.theme_config.reportProse.padding,
                  '--report-prose-gap': theme.theme_config.reportProse.gap,
                  '--report-section-heading-size': theme.theme_config.typography.sectionHeading.fontSize,
                  '--report-section-heading-weight': theme.theme_config.typography.sectionHeading.fontWeight,
                  '--report-section-heading-color': theme.theme_config.typography.sectionHeading.color,
                  '--report-body-text-size': theme.theme_config.typography.bodyText.fontSize,
                  '--report-body-text-weight': theme.theme_config.typography.bodyText.fontWeight,
                  '--report-body-text-color': theme.theme_config.typography.bodyText.color,
                  '--report-body-text-line-height': theme.theme_config.typography.bodyText.lineHeight,
                  '--report-spacing-section-gap': theme.theme_config.spacing.sectionGap,
                } as React.CSSProperties}
              >
                <ThesysRenderer data={sampleContent} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function OxfordReports() {
  return (
    <ReportThemeProvider adminMode>
      <ThemeControls />
    </ReportThemeProvider>
  );
}
