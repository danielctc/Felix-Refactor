import { useState } from "react";
import { DashboardLayout } from "@/components/DashboardLayout";
import { DashboardPage } from "@/components/DashboardPage";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, RadarChart, Radar, AreaChart, Area,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell
} from "recharts";
import { Palette, Save } from "lucide-react";
import { toast } from "sonner";
import { useDesignSystem } from "@/features/design-system/DesignSystemProvider";
import { ensureHslFormat, hslToHex, hexToHsl } from "@/features/design-system/utils";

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
}

const ChartColorEditor = ({ index, onColorChange }: ChartColorEditorProps) => {
  const [hslValue, setHslValue] = useState(
    getComputedStyle(document.documentElement).getPropertyValue(`--chart-${index + 1}`).trim()
  );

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

  return (
    <Card>
      <CardHeader className="pb-4">
        <CardTitle className="text-sm font-semibold">Chart Color {index + 1}</CardTitle>
        <CardDescription className="font-mono text-xs">
          --chart-{index + 1}
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-4">
          <div
            className="h-12 w-12 rounded-md border"
            style={{ backgroundColor: `hsl(${hslValue})` }}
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
      </CardContent>
    </Card>
  );
};

export default function AdminChartSystem() {
  const { tokens } = useDesignSystem();
  const [chartColors, setChartColors] = useState<string[]>(
    Array.from({ length: 10 }, (_, i) => 
      getComputedStyle(document.documentElement).getPropertyValue(`--chart-${i + 1}`).trim()
    )
  );

  const handleColorChange = (index: number, color: string) => {
    const newColors = [...chartColors];
    newColors[index] = color;
    setChartColors(newColors);
  };

  const handleSaveColors = () => {
    // In a real implementation, this would save to the design system
    toast.success("Chart colors updated successfully!");
  };

  const handleResetColors = () => {
    // Reset to default chart colors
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

  return (
    <DashboardLayout>
      <DashboardPage
        title="Chart System"
        breadcrumbs={[
          { label: "Admin", href: "/home" },
          { label: "Chart System" },
        ]}
        description={
          <p className="max-w-2xl text-sm text-muted-foreground">
            Customize chart colors and preview how they look across all chart types. Changes apply immediately to all reports.
          </p>
        }
        actions={
          <>
            <Button variant="outline" onClick={handleResetColors}>
              Reset to Defaults
            </Button>
            <Button onClick={handleSaveColors}>
              <Save className="mr-2 h-4 w-4" /> Save Chart System
            </Button>
          </>
        }
      >
        <Tabs defaultValue="preview" className="w-full">
          <TabsList className="grid w-full grid-cols-3 max-w-2xl">
            <TabsTrigger value="preview">
              <Palette className="mr-2 h-4 w-4" />
              Preview Charts
            </TabsTrigger>
            <TabsTrigger value="colors">Customize Colors</TabsTrigger>
            <TabsTrigger value="structure">Report Structure</TabsTrigger>
          </TabsList>

          <TabsContent value="preview" className="space-y-6 mt-6">
            <div className="grid gap-6">
              {/* Bar Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Bar Chart</CardTitle>
                  <CardDescription>Ideal for comparing categories</CardDescription>
                </CardHeader>
                <CardContent className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={BAR_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          color: 'hsl(var(--popover-foreground))'
                        }} 
                      />
                      <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                      <Bar dataKey="value" fill={getChartColors()[0]} />
                      <Bar dataKey="value2" fill={getChartColors()[1]} />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Line Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Line Chart</CardTitle>
                  <CardDescription>Perfect for showing trends over time</CardDescription>
                </CardHeader>
                <CardContent className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={LINE_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          color: 'hsl(var(--popover-foreground))'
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
                    <CardTitle>Pie Chart</CardTitle>
                    <CardDescription>Shows proportions and percentages</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <PieChart>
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
                            <Cell key={`cell-${index}`} fill={getChartColors()[index]} />
                          ))}
                        </Pie>
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--popover))', 
                            border: '1px solid hsl(var(--border))',
                            color: 'hsl(var(--popover-foreground))'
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
                    <CardTitle>Radar Chart</CardTitle>
                    <CardDescription>Multi-dimensional comparisons</CardDescription>
                  </CardHeader>
                  <CardContent className="h-[400px]">
                    <ResponsiveContainer width="100%" height="100%">
                      <RadarChart data={RADAR_DATA}>
                        <PolarGrid stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                        <PolarAngleAxis dataKey="subject" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                        <PolarRadiusAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: 'hsl(var(--popover))', 
                            border: '1px solid hsl(var(--border))',
                            color: 'hsl(var(--popover-foreground))'
                          }} 
                        />
                        <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                        <Radar name="Series A" dataKey="A" stroke={getChartColors()[4]} fill={getChartColors()[4]} fillOpacity={0.6} />
                        <Radar name="Series B" dataKey="B" stroke={getChartColors()[5]} fill={getChartColors()[5]} fillOpacity={0.6} />
                      </RadarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>

              {/* Area Chart */}
              <Card>
                <CardHeader>
                  <CardTitle>Area Chart</CardTitle>
                  <CardDescription>Visualize cumulative totals over time</CardDescription>
                </CardHeader>
                <CardContent className="h-[400px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={AREA_DATA}>
                      <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: 'hsl(var(--popover))', 
                          border: '1px solid hsl(var(--border))',
                          color: 'hsl(var(--popover-foreground))'
                        }} 
                      />
                      <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                      <Area type="monotone" dataKey="uv" stroke={getChartColors()[6]} fill={getChartColors()[6]} fillOpacity={0.6} />
                      <Area type="monotone" dataKey="pv" stroke={getChartColors()[7]} fill={getChartColors()[7]} fillOpacity={0.6} />
                      <Area type="monotone" dataKey="amt" stroke={getChartColors()[8]} fill={getChartColors()[8]} fillOpacity={0.6} />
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
                          style={{ backgroundColor: color }}
                        />
                        <Badge variant="outline" className="text-xs">
                          Chart {i + 1}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="colors" className="space-y-6 mt-6">
            <Card>
              <CardHeader>
                <CardTitle>Customize Chart Colors</CardTitle>
                <CardDescription>
                  Define HSL values for each chart color. Changes apply immediately to all previews.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {chartColors.map((_, index) => (
                    <ChartColorEditor
                      key={index}
                      index={index}
                      onColorChange={handleColorChange}
                    />
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="structure" className="space-y-6 mt-6">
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
