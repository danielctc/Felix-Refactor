import { useState, useEffect } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, RadarChart, Radar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell
} from "recharts";
import { Palette, Save, Download, Sparkles, FileText } from "lucide-react";
import { toast } from "sonner";
import { useDesignSystem } from "@/features/design-system/DesignSystemProvider";
import { ensureHslFormat, hslToHex, hexToHsl } from "@/features/design-system/utils";
import { useAllReportTypes, useUpdateReportTypeChartConfig, useReportTypeChartConfig } from "@/features/report-types/hooks";
import { generateGradientsFromColors, type ChartConfig, GRADIENT_PRESETS } from "@/lib/chartGradients";

// Sample data for chart previews
const BAR_DATA = [
  { name: 'Product A', value: 4000, value2: 2400 },
  { name: 'Product B', value: 3000, value2: 1398 },
  { name: 'Product C', value: 2000, value2: 9800 },
  { name: 'Product D', value: 2780, value2: 3908 },
];

const LINE_DATA = [
  { name: 'Jan', value: 4000, value2: 2400 },
  { name: 'Feb', value: 3000, value2: 1398 },
  { name: 'Mar', value: 2000, value2: 9800 },
  { name: 'Apr', value: 2780, value2: 3908 },
  { name: 'May', value: 1890, value2: 4800 },
  { name: 'Jun', value: 2390, value2: 3800 },
];

const PIE_DATA = [
  { name: 'Category A', value: 400 },
  { name: 'Category B', value: 300 },
  { name: 'Category C', value: 200 },
  { name: 'Category D', value: 100 },
];

const RADAR_DATA = [
  { subject: 'Performance', A: 120, B: 110 },
  { subject: 'Quality', A: 98, B: 130 },
  { subject: 'Speed', A: 86, B: 130 },
  { subject: 'Cost', A: 99, B: 100 },
  { subject: 'Innovation', A: 85, B: 90 },
];

const AREA_DATA = [
  { name: 'Page A', uv: 4000, pv: 2400, amt: 2400 },
  { name: 'Page B', uv: 3000, pv: 1398, amt: 2210 },
  { name: 'Page C', uv: 2000, pv: 9800, amt: 2290 },
  { name: 'Page D', uv: 2780, pv: 3908, amt: 2000 },
  { name: 'Page E', uv: 1890, pv: 4800, amt: 2181 },
];

interface ChartColorEditorProps {
  index: number;
  onColorChange: (index: number, color: string) => void;
  gradientAngle: number;
  onGradientAngleChange: (angle: number) => void;
}

const ChartColorEditor = ({ index, onColorChange, gradientAngle, onGradientAngleChange }: ChartColorEditorProps) => {
  const [hslValue, setHslValue] = useState(
    getComputedStyle(document.documentElement).getPropertyValue(`--chart-${index + 1}`).trim()
  );
  const [useGradient, setUseGradient] = useState(false);

  const handleBlur = () => {
    const formatted = ensureHslFormat(hslValue);
    if (!formatted) {
      toast.error("Please provide a valid HSL value or hex code.");
      return;
    }
    onColorChange(index, formatted);
    document.documentElement.style.setProperty(`--chart-${index + 1}`, formatted);
  };

  const handleColorPicker = (value: string) => {
    const hsl = hexToHsl(value);
    if (hsl) {
      setHslValue(hsl);
      onColorChange(index, hsl);
      document.documentElement.style.setProperty(`--chart-${index + 1}`, hsl);
    }
  };

  const getGradientPreview = () => {
    const match = hslValue.match(/(\d+)\s+(\d+)%\s+(\d+)%/);
    const lighterColor = match 
      ? `hsl(${match[1]} ${match[2]}% ${Math.min(parseInt(match[3]) + 20, 95)}%)`
      : `hsl(${hslValue})`;
    return `linear-gradient(${gradientAngle}deg, hsl(${hslValue}), ${lighterColor})`;
  };

  return (
    <Card>
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-sm font-semibold">Chart Color {index + 1}</CardTitle>
            <CardDescription className="font-mono text-xs">
              --chart-{index + 1}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Switch
              id={`gradient-${index}`}
              checked={useGradient}
              onCheckedChange={setUseGradient}
            />
            <Label htmlFor={`gradient-${index}`} className="text-xs cursor-pointer">
              Gradient
            </Label>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div
            className="h-12 w-12 rounded-md border"
            style={{ background: useGradient ? getGradientPreview() : `hsl(${hslValue})` }}
            aria-hidden
          />
          <input
            type="color"
            className="h-12 w-12 cursor-pointer rounded-md border"
            value={hslToHex(hslValue)}
            onChange={(e) => handleColorPicker(e.target.value)}
            aria-label={`Chart color ${index + 1} picker`}
          />
        </div>
        <div className="space-y-1">
          <Label htmlFor={`chart-${index + 1}-input`}>HSL value</Label>
          <Input
            id={`chart-${index + 1}-input`}
            value={hslValue}
            placeholder="221 83% 53%"
            onChange={(e) => setHslValue(e.target.value)}
            onBlur={handleBlur}
          />
        </div>
        {useGradient && (
          <div className="space-y-1">
            <Label htmlFor={`gradient-angle-${index}`} className="text-xs">
              Angle: {gradientAngle}°
            </Label>
            <Input
              id={`gradient-angle-${index}`}
              type="range"
              min="0"
              max="360"
              step="15"
              value={gradientAngle}
              onChange={(e) => onGradientAngleChange(parseInt(e.target.value))}
              className="w-full"
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default function AdminChartSystem() {
  const { tokens } = useDesignSystem();
  const { data: reportTypes } = useAllReportTypes();
  const [selectedReportType, setSelectedReportType] = useState<string | null>(null);
  const { data: reportTypeChartConfig } = useReportTypeChartConfig(selectedReportType);
  const updateReportTypeChartConfig = useUpdateReportTypeChartConfig();
  
  const [chartColors, setChartColors] = useState<string[]>(
    Array.from({ length: 10 }, (_, i) => 
      getComputedStyle(document.documentElement).getPropertyValue(`--chart-${i + 1}`).trim()
    )
  );
  const [useGradients, setUseGradients] = useState(false);
  const [gradientAngle, setGradientAngle] = useState(135);

  useEffect(() => {
    if (reportTypeChartConfig) {
      setChartColors(reportTypeChartConfig.colors.map(c => c.replace('hsl(', '').replace(')', '')));
      setUseGradients(reportTypeChartConfig.useGradients);
    }
  }, [reportTypeChartConfig]);

  const handleColorChange = (index: number, color: string) => {
    const newColors = [...chartColors];
    newColors[index] = color;
    setChartColors(newColors);
  };

  const handleSaveToGlobal = () => {
    // Apply to CSS variables globally
    chartColors.forEach((color, i) => {
      document.documentElement.style.setProperty(`--chart-${i + 1}`, color);
    });
    toast.success("Chart colors applied globally!");
  };

  const handleApplyToReportType = async () => {
    if (!selectedReportType) {
      toast.error("Please select a report type first");
      return;
    }

    const chartConfig: ChartConfig = {
      colors: chartColors.map(c => `hsl(${c})`),
      useGradients,
      gradients: useGradients ? generateGradientsFromColors(chartColors.map(c => `hsl(${c})`)) : [],
    };

    try {
      await updateReportTypeChartConfig.mutateAsync({
        id: selectedReportType,
        chartConfig,
      });
      toast.success(`Chart system applied to ${reportTypes?.find(rt => rt.id === selectedReportType)?.name}!`);
    } catch (error) {
      toast.error("Failed to save chart configuration");
      console.error(error);
    }
  };

  const handleResetColors = () => {
    const defaultColors = [
      "221 83% 53%", // chart-1 (blue)
      "142 76% 36%", // chart-2 (green)
      "47 96% 53%",  // chart-3 (yellow)
      "0 84% 60%",   // chart-4 (red)
      "280 65% 60%", // chart-5 (purple)
      "173 58% 39%", // chart-6 (teal)
      "24 95% 53%",  // chart-7 (orange)
      "339 90% 51%", // chart-8 (pink)
      "43 74% 66%",  // chart-9 (amber)
      "262 52% 47%", // chart-10 (indigo)
    ];

    defaultColors.forEach((color, i) => {
      document.documentElement.style.setProperty(`--chart-${i + 1}`, color);
    });
    setChartColors(defaultColors);
    toast.success("Chart colors reset to defaults");
  };

  const getChartColors = () => {
    return chartColors.map((color, i) => `hsl(${color})`);
  };

  const getGradientUrl = (index: number) => {
    if (!useGradients) return getChartColors()[index];
    const color = getChartColors()[index];
    return `url(#gradient-${index})`;
  };

  const renderGradientDefs = () => {
    if (!useGradients) return null;
    
    return (
      <defs>
        {chartColors.map((color, index) => {
          const hslColor = `hsl(${color})`;
          // Create a lighter version by increasing lightness
          const match = color.match(/(\d+)\s+(\d+)%\s+(\d+)%/);
          const lighterColor = match 
            ? `hsl(${match[1]} ${match[2]}% ${Math.min(parseInt(match[3]) + 20, 95)}%)`
            : hslColor;
          
          return (
            <linearGradient
              key={`gradient-${index}`}
              id={`gradient-${index}`}
              x1="0%"
              y1="0%"
              x2="100%"
              y2="100%"
              gradientTransform={`rotate(${gradientAngle})`}
            >
              <stop offset="0%" stopColor={hslColor} />
              <stop offset="100%" stopColor={lighterColor} />
            </linearGradient>
          );
        })}
      </defs>
    );
  };

  return (
    <DashboardLayout>
      <DashboardPage
        title="Chart System"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Chart System" },
        ]}
        description={
          <div className="space-y-4 max-w-3xl">
            <p className="text-sm text-muted-foreground">
              Customize chart colors and preview how they look across all chart types. Apply to specific report types or globally.
            </p>
            
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="flex-1">
                  <Label htmlFor="report-type-select" className="text-sm font-medium">
                    Target Report Type
                  </Label>
                  <Select value={selectedReportType || ""} onValueChange={setSelectedReportType}>
                    <SelectTrigger id="report-type-select" className="mt-2">
                      <SelectValue placeholder="Select a report type..." />
                    </SelectTrigger>
                    <SelectContent>
                      {reportTypes?.map((type) => (
                        <SelectItem key={type.id} value={type.id}>
                          {type.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center gap-2 pt-6">
                  <Switch
                    id="gradient-mode"
                    checked={useGradients}
                    onCheckedChange={setUseGradients}
                  />
                  <Label htmlFor="gradient-mode" className="text-sm cursor-pointer">
                    <Sparkles className="inline h-4 w-4 mr-1" />
                    Use Gradients
                  </Label>
                </div>
              </div>
              
              {useGradients && (
                <Card className="bg-muted/30">
                  <CardContent className="pt-6 space-y-4">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="gradient-angle" className="text-sm font-medium">
                          Gradient Angle: {gradientAngle}°
                        </Label>
                      </div>
                      <Input
                        id="gradient-angle"
                        type="range"
                        min="0"
                        max="360"
                        step="15"
                        value={gradientAngle}
                        onChange={(e) => setGradientAngle(parseInt(e.target.value))}
                        className="w-full"
                      />
                    </div>
                    
                    <div className="space-y-2">
                      <Label className="text-sm font-medium">Gradient Preview</Label>
                      <div className="grid grid-cols-5 gap-2">
                        {getChartColors().slice(0, 5).map((color, i) => {
                          const match = chartColors[i].match(/(\d+)\s+(\d+)%\s+(\d+)%/);
                          const lighterColor = match 
                            ? `hsl(${match[1]} ${match[2]}% ${Math.min(parseInt(match[3]) + 20, 95)}%)`
                            : color;
                          
                          return (
                            <div key={i} className="space-y-1">
                              <div
                                className="h-16 rounded-md border shadow-sm"
                                style={{ 
                                  background: `linear-gradient(${gradientAngle}deg, ${color}, ${lighterColor})` 
                                }}
                              />
                              <p className="text-xs text-center text-muted-foreground">Color {i + 1}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        }
        actions={
          <>
            <Button variant="outline" onClick={handleResetColors}>
              Reset to Defaults
            </Button>
            <Button variant="outline" onClick={handleSaveToGlobal}>
              <Save className="mr-2 h-4 w-4" /> Apply Globally
            </Button>
            <Button 
              onClick={handleApplyToReportType}
              disabled={!selectedReportType || updateReportTypeChartConfig.isPending}
            >
              <Download className="mr-2 h-4 w-4" /> 
              Apply to Report Type
            </Button>
          </>
        }
      >
        <Tabs defaultValue="preview" className="w-full">
          <TabsList className="grid w-full grid-cols-4 max-w-3xl">
            <TabsTrigger value="preview">
              <Palette className="mr-2 h-4 w-4" />
              Preview
            </TabsTrigger>
            <TabsTrigger value="colors">Colors</TabsTrigger>
            <TabsTrigger value="text-blocks">
              <FileText className="mr-2 h-4 w-4" />
              Text Blocks
            </TabsTrigger>
            <TabsTrigger value="structure">Structure</TabsTrigger>
          </TabsList>

          <TabsContent value="preview" className="space-y-6 mt-6">
            <div className="grid gap-6">
              {/* Bar Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Bar Chart {useGradients && <Badge className="ml-2">Gradients</Badge>}</CardTitle>
                  <CardDescription>Ideal for comparing categories</CardDescription>
                </CardHeader>
                <CardContent className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={BAR_DATA}>
                      {renderGradientDefs()}
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '0.5rem',
                          color: 'hsl(var(--popover-foreground))',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                        }} 
                      />
                      <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                      <Bar dataKey="value" fill={useGradients ? getGradientUrl(0) : getChartColors()[0]} />
                      <Bar dataKey="value2" fill={useGradients ? getGradientUrl(1) : getChartColors()[1]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Line Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Line Chart {useGradients && <Badge className="ml-2">Gradients</Badge>}</CardTitle>
                  <CardDescription>Perfect for showing trends over time</CardDescription>
                </CardHeader>
                <CardContent className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={LINE_DATA}>
                      {renderGradientDefs()}
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '0.5rem',
                          color: 'hsl(var(--popover-foreground))',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                        }} 
                      />
                      <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                      <Line type="monotone" dataKey="value" stroke={getChartColors()[2]} strokeWidth={2} />
                      <Line type="monotone" dataKey="value2" stroke={getChartColors()[3]} strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Two Column Layout */}
              <div className="grid gap-6 lg:grid-cols-2">
                {/* Pie Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>Pie Chart {useGradients && <Badge className="ml-2">Gradients</Badge>}</CardTitle>
                    <CardDescription>Shows proportions and percentages</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
                        {renderGradientDefs()}
                        <Pie
                          data={PIE_DATA}
                          dataKey="value"
                          nameKey="name"
                          cx="50%"
                          cy="50%"
                          outerRadius={100}
                          label={{ fill: 'hsl(var(--foreground))', fontSize: 12 }}
                        >
                          {PIE_DATA.map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={useGradients ? getGradientUrl(index) : getChartColors()[index]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--popover))', 
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '0.5rem',
                            color: 'hsl(var(--popover-foreground))',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                          }} 
                        />
                        <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                      </PieChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>

                {/* Radar Chart */}
                <Card>
                  <CardHeader>
                    <CardTitle>Radar Chart {useGradients && <Badge className="ml-2">Gradients</Badge>}</CardTitle>
                    <CardDescription>Multi-dimensional comparisons</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={RADAR_DATA}>
                        {renderGradientDefs()}
                        <PolarGrid stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                        <PolarRadiusAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--popover))', 
                            border: '1px solid hsl(var(--border))',
                            borderRadius: '0.5rem',
                            color: 'hsl(var(--popover-foreground))',
                            boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                          }} 
                        />
                        <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                        <Radar 
                          name="Series A" 
                          dataKey="A" 
                          stroke={getChartColors()[4]} 
                          fill={useGradients ? getGradientUrl(4) : getChartColors()[4]} 
                          fillOpacity={0.6} 
                        />
                        <Radar 
                          name="Series B" 
                          dataKey="B" 
                          stroke={getChartColors()[5]} 
                          fill={useGradients ? getGradientUrl(5) : getChartColors()[5]} 
                          fillOpacity={0.6} 
                        />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Area Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Area Chart {useGradients && <Badge className="ml-2">Gradients</Badge>}</CardTitle>
                  <CardDescription>Visualize cumulative totals over time</CardDescription>
                </CardHeader>
                <CardContent className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={AREA_DATA}>
                      {renderGradientDefs()}
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          borderRadius: '0.5rem',
                          color: 'hsl(var(--popover-foreground))',
                          boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                        }} 
                      />
                      <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                      <Area 
                        type="monotone" 
                        dataKey="uv" 
                        stroke={getChartColors()[6]} 
                        fill={useGradients ? getGradientUrl(6) : getChartColors()[6]} 
                        fillOpacity={0.6} 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="pv" 
                        stroke={getChartColors()[7]} 
                        fill={useGradients ? getGradientUrl(7) : getChartColors()[7]} 
                        fillOpacity={0.6} 
                      />
                      <Area 
                        type="monotone" 
                        dataKey="amt" 
                        stroke={getChartColors()[8]} 
                        fill={useGradients ? getGradientUrl(8) : getChartColors()[8]} 
                        fillOpacity={0.6} 
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Color Palette Overview */}
              <Card>
                <CardHeader>
                  <CardTitle>Current Chart Palette</CardTitle>
                  <CardDescription>These colors are applied across all chart types</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-5 gap-4">
                    {getChartColors().map((color, i) => (
                      <div key={i} className="space-y-2 text-center">
                        <div
                          className="h-20 rounded-lg border shadow-sm"
                          style={{ 
                            background: useGradients 
                              ? `linear-gradient(${gradientAngle}deg, ${color}, ${color.replace(/(\d+)%\)$/, (_, p1) => `${Math.min(parseInt(p1) + 20, 95)}%)`)})` 
                              : color 
                          }}
                        />
                        <Badge variant="outline" className="text-xs">
                          Chart {i + 1}
                        </Badge>
                      </div>
                    ))}
                  </div>
                  
                  {useGradients && (
                    <div className="mt-6 pt-6 border-t">
                      <Label htmlFor="gradient-angle">Gradient Angle: {gradientAngle}°</Label>
                      <input
                        id="gradient-angle"
                        type="range"
                        min="0"
                        max="360"
                        value={gradientAngle}
                        onChange={(e) => setGradientAngle(parseInt(e.target.value))}
                        className="w-full mt-2"
                      />
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="colors" className="space-y-6 mt-6">
            {/* Gradient Presets */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5" />
                  Gradient Theme Presets
                </CardTitle>
                <CardDescription>
                  Apply professional gradient themes with one click
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                  {Object.entries(GRADIENT_PRESETS).map(([name, gradients]) => (
                    <Card key={name} className="overflow-hidden cursor-pointer hover:ring-2 ring-primary transition-all"
                      onClick={() => {
                        const colors = gradients.map(g => g.colors[0].replace('hsl(', '').replace(')', ''));
                        setChartColors(colors);
                        colors.forEach((color, i) => {
                          document.documentElement.style.setProperty(`--chart-${i + 1}`, color);
                        });
                        setUseGradients(true);
                        toast.success(`Applied ${name} theme!`);
                      }}
                    >
                      <div className="h-20" style={{
                        background: `linear-gradient(135deg, ${gradients.map(g => g.colors[0]).join(', ')})`
                      }} />
                      <CardContent className="pt-4">
                        <p className="text-sm font-medium capitalize text-center">{name}</p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Customize Chart Colors</CardTitle>
                <CardDescription>
                  Define HSL values for each chart color. Toggle gradients per color. Changes apply immediately to all previews.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {chartColors.map((_, index) => (
                    <ChartColorEditor
                      key={index}
                      index={index}
                      onColorChange={handleColorChange}
                      gradientAngle={gradientAngle}
                      onGradientAngleChange={setGradientAngle}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="text-blocks" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Thesys Text Components</CardTitle>
                <CardDescription>
                  These are the text block styles supported by the Thesys API for structured reports
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* TextContent Example */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">TextContent</h3>
                    <Badge variant="outline">markdown</Badge>
                  </div>
                  <div className="p-4 rounded-lg border bg-card">
                    <p className="text-sm leading-relaxed">
                      Standard paragraph text with <strong>markdown support</strong>. Use this for body content,
                      explanations, and <em>detailed analysis</em>. Supports **bold**, *italic*, and `code`.
                    </p>
                  </div>
                  <code className="text-xs block p-2 bg-muted rounded">
                    {`{ "type": "TextContent", "content": "Your markdown text here..." }`}
                  </code>
                </div>

                {/* Callout Examples */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Callout</h3>
                    <Badge variant="outline">4 variants</Badge>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="p-4 rounded-lg border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-950/20">
                      <p className="text-sm font-semibold text-blue-700 dark:text-blue-300 mb-1">Info</p>
                      <p className="text-sm text-blue-600 dark:text-blue-400">Helpful information or tips</p>
                    </div>
                    <div className="p-4 rounded-lg border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
                      <p className="text-sm font-semibold text-yellow-700 dark:text-yellow-300 mb-1">Warning</p>
                      <p className="text-sm text-yellow-600 dark:text-yellow-400">Important considerations</p>
                    </div>
                    <div className="p-4 rounded-lg border-l-4 border-green-500 bg-green-50 dark:bg-green-950/20">
                      <p className="text-sm font-semibold text-green-700 dark:text-green-300 mb-1">Success</p>
                      <p className="text-sm text-green-600 dark:text-green-400">Positive outcomes or wins</p>
                    </div>
                    <div className="p-4 rounded-lg border-l-4 border-red-500 bg-red-50 dark:bg-red-950/20">
                      <p className="text-sm font-semibold text-red-700 dark:text-red-300 mb-1">Error</p>
                      <p className="text-sm text-red-600 dark:text-red-400">Critical issues or problems</p>
                    </div>
                  </div>
                  <code className="text-xs block p-2 bg-muted rounded">
                    {`{ "type": "Callout", "variant": "info|warning|success|error", "title": "Title", "content": "Message" }`}
                  </code>
                </div>

                {/* Header Example */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Header</h3>
                    <Badge variant="outline">section divider</Badge>
                  </div>
                  <div className="space-y-2">
                    <div className="p-4 rounded-lg border bg-gradient-to-r from-primary/10 to-transparent">
                      <h2 className="text-xl font-bold">Section Header</h2>
                      <p className="text-sm text-muted-foreground mt-1">Optional subtitle or description</p>
                    </div>
                  </div>
                  <code className="text-xs block p-2 bg-muted rounded">
                    {`{ "type": "Header", "title": "Section Title", "subtitle": "Optional subtitle" }`}
                  </code>
                </div>

                {/* Card Example */}
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="font-semibold">Card</h3>
                    <Badge variant="outline">highlighted content</Badge>
                  </div>
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-base">Card Title</CardTitle>
                      <CardDescription>
                        Use cards to highlight key points, metrics, or grouped information
                      </CardDescription>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground">
                        Card content goes here with proper spacing and typography
                      </p>
                    </CardContent>
                  </Card>
                  <code className="text-xs block p-2 bg-muted rounded">
                    {`{ "type": "Card", "title": "Title", "description": "Description", "content": "Body" }`}
                  </code>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="structure" className="space-y-6 mt-6">
            {/* Mock Report Preview */}
            <Card>
              <CardHeader>
                <CardTitle>Live Report Preview</CardTitle>
                <CardDescription>
                  See how your chart system looks in a real report layout
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-8 max-w-5xl mx-auto">
                {/* Report Header */}
                <div className="space-y-4">
                  <div className="flex items-start justify-between">
                    <div>
                      <Badge variant="outline" className="mb-3">Q4 2024 Analysis</Badge>
                      <h1 className="text-4xl font-bold tracking-tight">Technology Vendor Assessment</h1>
                      <p className="text-lg text-muted-foreground mt-2">
                        Comprehensive market analysis and strategic recommendations
                      </p>
                    </div>
                    <Badge className="text-xs">Draft</Badge>
                  </div>
                  <div className="flex items-center gap-6 text-sm text-muted-foreground">
                    <span>Generated: {new Date().toLocaleDateString()}</span>
                    <span>•</span>
                    <span>Report ID: RPT-2024-001</span>
                  </div>
                </div>

                {/* Executive Summary Callout */}
                <div className="p-6 rounded-lg border-l-4 border-blue-500 bg-blue-50 dark:bg-blue-950/20">
                  <h3 className="text-lg font-semibold text-blue-700 dark:text-blue-300 mb-2">
                    Executive Summary
                  </h3>
                  <p className="text-sm text-blue-600 dark:text-blue-400 leading-relaxed">
                    This report analyzes market trends across Q4 2024, highlighting key performance indicators
                    and strategic opportunities. Our findings indicate strong growth potential in emerging
                    technologies with a 34% increase in market adoption.
                  </p>
                </div>

                {/* Section: Market Overview */}
                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-primary/10 to-transparent p-4 rounded-lg border-b-2 border-primary/20">
                    <h2 className="text-2xl font-bold">Market Overview</h2>
                    <p className="text-sm text-muted-foreground mt-1">Analysis of current market conditions</p>
                  </div>
                  
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    The technology sector has experienced significant transformation throughout Q4 2024. 
                    Our analysis reveals three critical trends: accelerated cloud adoption, increased focus 
                    on AI capabilities, and growing emphasis on security infrastructure. These trends are 
                    reflected in the performance metrics below.
                  </p>

                  {/* Embedded Bar Chart */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Quarterly Performance Metrics</CardTitle>
                      <CardDescription>Revenue and growth trends across product lines</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={BAR_DATA}>
                          {renderGradientDefs()}
                          <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                          <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                          <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                          <Tooltip 
                            contentStyle={{ 
                              backgroundColor: 'hsl(var(--popover))', 
                              border: '1px solid hsl(var(--border))',
                              borderRadius: '0.5rem',
                              color: 'hsl(var(--popover-foreground))',
                              boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                            }} 
                          />
                          <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                          <Bar dataKey="value" fill={useGradients ? getGradientUrl(0) : getChartColors()[0]} />
                          <Bar dataKey="value2" fill={useGradients ? getGradientUrl(1) : getChartColors()[1]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </CardContent>
                  </Card>
                </div>

                {/* Section: Trend Analysis */}
                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-primary/10 to-transparent p-4 rounded-lg border-b-2 border-primary/20">
                    <h2 className="text-2xl font-bold">Trend Analysis</h2>
                    <p className="text-sm text-muted-foreground mt-1">6-month performance trajectory</p>
                  </div>

                  {/* Two Column: Text + Chart */}
                  <div className="grid gap-6 lg:grid-cols-2">
                    <div className="space-y-3">
                      <h3 className="text-lg font-semibold">Key Findings</h3>
                      <ul className="space-y-2 text-sm text-muted-foreground">
                        <li className="flex items-start gap-2">
                          <Badge variant="outline" className="mt-0.5 shrink-0">1</Badge>
                          <span>Sustained growth momentum with 15% month-over-month increase</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Badge variant="outline" className="mt-0.5 shrink-0">2</Badge>
                          <span>Peak performance achieved in March with $9.8M revenue</span>
                        </li>
                        <li className="flex items-start gap-2">
                          <Badge variant="outline" className="mt-0.5 shrink-0">3</Badge>
                          <span>Strong recovery in June following seasonal adjustments</span>
                        </li>
                      </ul>

                      {/* Warning Callout */}
                      <div className="mt-4 p-4 rounded-lg border-l-4 border-yellow-500 bg-yellow-50 dark:bg-yellow-950/20">
                        <p className="text-sm font-semibold text-yellow-700 dark:text-yellow-300 mb-1">
                          Important Note
                        </p>
                        <p className="text-sm text-yellow-600 dark:text-yellow-400">
                          May figures reflect planned maintenance downtime affecting transaction volumes
                        </p>
                      </div>
                    </div>

                    <Card>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-base">Monthly Trends</CardTitle>
                      </CardHeader>
                      <CardContent className="h-[280px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={LINE_DATA}>
                            {renderGradientDefs()}
                            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                            <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                            <YAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 12 }} />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'hsl(var(--popover))', 
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '0.5rem',
                                color: 'hsl(var(--popover-foreground))',
                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                              }} 
                            />
                            <Legend wrapperStyle={{ color: 'hsl(var(--foreground))', fontSize: 12 }} />
                            <Line type="monotone" dataKey="value" stroke={getChartColors()[2]} strokeWidth={2} />
                            <Line type="monotone" dataKey="value2" stroke={getChartColors()[3]} strokeWidth={2} />
                          </LineChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Section: Competitive Landscape */}
                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-primary/10 to-transparent p-4 rounded-lg border-b-2 border-primary/20">
                    <h2 className="text-2xl font-bold">Competitive Landscape</h2>
                    <p className="text-sm text-muted-foreground mt-1">Market share and positioning analysis</p>
                  </div>

                  <div className="grid gap-6 lg:grid-cols-2">
                    {/* Pie Chart */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Market Distribution</CardTitle>
                        <CardDescription className="text-xs">By category segment</CardDescription>
                      </CardHeader>
                      <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <PieChart>
                            {renderGradientDefs()}
                            <Pie
                              data={PIE_DATA}
                              dataKey="value"
                              nameKey="name"
                              cx="50%"
                              cy="50%"
                              outerRadius={80}
                              label={{ fill: 'hsl(var(--foreground))', fontSize: 11 }}
                            >
                              {PIE_DATA.map((entry, index) => (
                                <Cell key={`cell-${index}`} fill={useGradients ? getGradientUrl(index) : getChartColors()[index]} />
                              ))}
                            </Pie>
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'hsl(var(--popover))', 
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '0.5rem',
                                color: 'hsl(var(--popover-foreground))',
                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                              }} 
                            />
                            <Legend wrapperStyle={{ color: 'hsl(var(--foreground))', fontSize: 11 }} />
                          </PieChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>

                    {/* Radar Chart */}
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-base">Performance Dimensions</CardTitle>
                        <CardDescription className="text-xs">Multi-factor comparison</CardDescription>
                      </CardHeader>
                      <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <RadarChart data={RADAR_DATA}>
                            {renderGradientDefs()}
                            <PolarGrid stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                            <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 11 }} />
                            <PolarRadiusAxis tick={{ fill: 'hsl(var(--muted-foreground))', fontSize: 10 }} />
                            <Tooltip 
                              contentStyle={{ 
                                backgroundColor: 'hsl(var(--popover))', 
                                border: '1px solid hsl(var(--border))',
                                borderRadius: '0.5rem',
                                color: 'hsl(var(--popover-foreground))',
                                boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'
                              }} 
                            />
                            <Legend wrapperStyle={{ color: 'hsl(var(--foreground))', fontSize: 11 }} />
                            <Radar 
                              name="Vendor A" 
                              dataKey="A" 
                              stroke={getChartColors()[4]} 
                              fill={useGradients ? getGradientUrl(4) : getChartColors()[4]} 
                              fillOpacity={0.6} 
                            />
                            <Radar 
                              name="Vendor B" 
                              dataKey="B" 
                              stroke={getChartColors()[5]} 
                              fill={useGradients ? getGradientUrl(5) : getChartColors()[5]} 
                              fillOpacity={0.6} 
                            />
                          </RadarChart>
                        </ResponsiveContainer>
                      </CardContent>
                    </Card>
                  </div>
                </div>

                {/* Section: Recommendations */}
                <div className="space-y-4">
                  <div className="bg-gradient-to-r from-primary/10 to-transparent p-4 rounded-lg border-b-2 border-primary/20">
                    <h2 className="text-2xl font-bold">Strategic Recommendations</h2>
                    <p className="text-sm text-muted-foreground mt-1">Actionable insights for next quarter</p>
                  </div>

                  {/* Success Callout */}
                  <div className="p-6 rounded-lg border-l-4 border-green-500 bg-green-50 dark:bg-green-950/20">
                    <h3 className="text-lg font-semibold text-green-700 dark:text-green-300 mb-2">
                      Top Priority Actions
                    </h3>
                    <ul className="space-y-2 text-sm text-green-600 dark:text-green-400">
                      <li>• Expand into Category A segment with projected 400 unit potential</li>
                      <li>• Strengthen quality metrics to match Vendor B's 130-point benchmark</li>
                      <li>• Capitalize on innovation gap with accelerated product development</li>
                    </ul>
                  </div>

                  <p className="text-sm leading-relaxed text-muted-foreground">
                    Based on comprehensive analysis across market dynamics, competitive positioning, and 
                    performance trends, we recommend a three-pronged approach focusing on market expansion, 
                    operational excellence, and strategic innovation investment for Q1 2025.
                  </p>
                </div>

                {/* Report Footer */}
                <div className="pt-6 mt-6 border-t">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>Confidential - Internal Use Only</span>
                    <span>Page 1 of 1</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <div className="grid gap-6 lg:grid-cols-2">
              {/* Before: With Accordions (Bad UX) */}
              <Card className="border-destructive/50">
                <CardHeader>
                  <Badge variant="destructive" className="w-fit mb-2">❌ Bad UX - Removed</Badge>
                  <CardTitle>Old: Hidden Content (Accordions)</CardTitle>
                  <CardDescription>
                    Charts hidden behind accordions require extra clicks and hide valuable insights
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="border rounded-lg overflow-hidden opacity-60">
                    <div className="bg-muted px-4 py-3 flex items-center justify-between cursor-not-allowed">
                      <span className="font-semibold text-sm">▶ Market Analysis</span>
                      <span className="text-xs text-muted-foreground">Click to expand</span>
                    </div>
                    <div className="px-4 py-2 text-xs text-muted-foreground italic">
                      Chart content hidden...
                    </div>
                  </div>
                  <div className="border rounded-lg overflow-hidden opacity-60">
                    <div className="bg-muted px-4 py-3 flex items-center justify-between cursor-not-allowed">
                      <span className="font-semibold text-sm">▶ Performance Metrics</span>
                      <span className="text-xs text-muted-foreground">Click to expand</span>
                    </div>
                    <div className="px-4 py-2 text-xs text-muted-foreground italic">
                      Chart content hidden...
                    </div>
                  </div>
                  <div className="mt-4 p-4 bg-destructive/10 rounded-lg border border-destructive/20">
                    <p className="text-sm font-semibold text-destructive mb-2">Why this is bad:</p>
                    <ul className="text-xs space-y-1 text-muted-foreground list-disc list-inside">
                      <li>Users must click each section to see charts</li>
                      <li>Can't compare multiple charts at once</li>
                      <li>Hidden content is often missed entirely</li>
                      <li>Slows down report reading experience</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>

              {/* After: Always Visible (Good UX) */}
              <Card className="border-success/50">
                <CardHeader>
                  <Badge variant="outline" className="w-fit mb-2 border-success text-success">✓ Good UX - Current</Badge>
                  <CardTitle>New: Always Visible Content</CardTitle>
                  <CardDescription>
                    All charts and insights visible immediately for better comprehension
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="border rounded-lg bg-card overflow-hidden">
                    <div className="bg-muted/50 px-4 py-3 border-b">
                      <span className="font-semibold text-sm">Market Analysis</span>
                    </div>
                    <div className="p-4">
                      <div className="h-32 bg-gradient-to-br from-chart-1/20 to-chart-2/20 rounded-lg flex items-center justify-center text-xs text-muted-foreground">
                        Chart always visible
                      </div>
                    </div>
                  </div>
                  <div className="border rounded-lg bg-card overflow-hidden">
                    <div className="bg-muted/50 px-4 py-3 border-b">
                      <span className="font-semibold text-sm">Performance Metrics</span>
                    </div>
                    <div className="p-4">
                      <div className="h-32 bg-gradient-to-br from-chart-3/20 to-chart-4/20 rounded-lg flex items-center justify-center text-xs text-muted-foreground">
                        Chart always visible
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 p-4 bg-success/10 rounded-lg border border-success/20">
                    <p className="text-sm font-semibold text-success mb-2">Benefits:</p>
                    <ul className="text-xs space-y-1 text-muted-foreground list-disc list-inside">
                      <li>All insights immediately accessible</li>
                      <li>Easy to compare multiple charts</li>
                      <li>Better flow when reading reports</li>
                      <li>Professional, executive-ready format</li>
                    </ul>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Design Principles */}
            <Card>
              <CardHeader>
                <CardTitle>Report Design Principles</CardTitle>
                <CardDescription>
                  Guidelines for creating effective, professional reports
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      <Badge variant="outline" className="border-success text-success">✓</Badge>
                      Do
                    </h4>
                    <ul className="text-sm space-y-1 text-muted-foreground list-disc list-inside">
                      <li>Show all charts immediately</li>
                      <li>Use clear section headers</li>
                      <li>Maintain consistent spacing</li>
                      <li>Apply semantic chart colors</li>
                      <li>Group related visualizations</li>
                    </ul>
                  </div>
                  <div className="space-y-2">
                    <h4 className="font-semibold text-sm flex items-center gap-2">
                      <Badge variant="destructive">✗</Badge>
                      Don't
                    </h4>
                    <ul className="text-sm space-y-1 text-muted-foreground list-disc list-inside">
                      <li>Hide content behind accordions</li>
                      <li>Use unclear section titles</li>
                      <li>Overcrowd single sections</li>
                      <li>Mix unrelated chart types</li>
                      <li>Use random color schemes</li>
                    </ul>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </DashboardPage>
    </DashboardLayout>
  );
}
