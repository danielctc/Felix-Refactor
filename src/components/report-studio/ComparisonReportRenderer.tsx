import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  AreaChart,
  Area,
} from "recharts";

// Import custom chart components
import { TechFitMapWithExplanation } from "./TechFitMapWithExplanation";
import { SignalCurveWithExplanation } from "./SignalCurveWithExplanation";
import { ValueMapWithExplanation } from "./ValueMapWithExplanation";
import { SignalHorizonWithExplanation } from "./SignalHorizonWithExplanation";
import { FeaturePriorityGridWithExplanation } from "./FeaturePriorityGridWithExplanation";
import { AdoptionCurves } from "./AdoptionCurves";
import { CapabilityLadderWithExplanation } from "./CapabilityLadderWithExplanation";

// Utility function to format markdown content with proper paragraph breaks
function formatMarkdownWithParagraphs(text: unknown): string {
  // Guard against non-string values (objects, arrays, undefined, null)
  if (!text || typeof text !== 'string') return '';
  
  // Convert literal \n escape sequences to actual newlines
  let processed = text.replace(/\\n/g, '\n');
  
  // Convert literal \* to actual asterisks for markdown lists
  processed = processed.replace(/\\\*/g, '*');
  
  // If text already has double newlines, it's already formatted
  if (processed.includes('\n\n')) {
    return processed;
  }
  
  // Split by sentences and group into paragraphs (every 2-3 sentences)
  const sentences = processed.split(/(?<=[.!?])\s+/);
  const paragraphs: string[] = [];
  let currentParagraph: string[] = [];
  
  sentences.forEach((sentence, i) => {
    currentParagraph.push(sentence);
    // Create a new paragraph every 2-3 sentences
    if (currentParagraph.length >= 2 || i === sentences.length - 1) {
      paragraphs.push(currentParagraph.join(' '));
      currentParagraph = [];
    }
  });
  
  if (currentParagraph.length > 0) {
    paragraphs.push(currentParagraph.join(' '));
  }
  
  // Join with double newlines to create markdown paragraphs
  return paragraphs.filter(p => p.trim()).join('\n\n');
}

// Chart color palette - matching the classic report colors (blue, green, orange, grey)
const CHART_COLORS = [
  "#4285f4", // Blue (primary)
  "#34a853", // Green
  "#ea8c00", // Orange/Amber  
  "#9aa0a6", // Grey
  "#fbbc04", // Yellow
  "#46bdc6", // Teal
  "#7baaf7", // Light blue
  "#f07b72", // Coral
];

interface ChartData {
  chartType: string;
  title?: string;
  data?: any[];
  config?: Record<string, any>;
}

interface ComparisonSection {
  title: string;
  content: string;
  charts?: ChartData[];
  subsections?: Array<{
    title: string;
    content: string;
    charts?: ChartData[];
  }>;
}

interface Partner {
  name: string;
  description?: string;
  relevance?: string;
  website?: string;
  tier?: string;
}

interface InnovationAnalysis {
  summary?: string;
  opportunities?: string[];
  risks?: string[];
  recommendations?: string[];
  models?: any[];
}

interface ComparisonReportData {
  reportTitle?: string;
  title?: string;
  sections?: ComparisonSection[];
  partners?: Record<string, Partner[]> | Partner[];
  innovation_analysis?: InnovationAnalysis;
  summary?: string;
  executive_summary?: string;
  signalCurve?: any[];
  signal_curve?: any[];
  signalHorizon?: any[];
  signal_horizon?: any[];
  techFitMap?: any[];
  tech_fit_map?: any[];
  valueMap?: any[];
  value_map?: any[];
  adoptionCurves?: any;
  adoption_curves?: any;
  featurePriorityGrid?: any[];
  feature_priority_grid?: any[];
  capabilityLadder?: any[];
  capability_ladder?: any[];
  meta?: {
    generatedAt?: string;
    subject?: string;
    [key: string]: any;
  };
}

interface ComparisonReportRendererProps {
  data: ComparisonReportData;
}

// Normalize chart data to handle various formats from AI
function normalizeChartData(data: any[]): { data: any[], isMultiKey: boolean, valueKeys: string[] } {
  if (!Array.isArray(data) || data.length === 0) {
    return { data: [], isMultiKey: false, valueKeys: ['value'] };
  }
  
  // Check if data has nested series (e.g., { name: "Accuracy (%)", series: [...] })
  if (data.length === 1 && data[0]?.series && Array.isArray(data[0].series)) {
    const normalizedData = data[0].series.map((item: any) => ({
      name: item.name || item.label || item.x || `Point ${item.t || ''}`,
      value: item.value ?? item.y ?? 0,
      ...item
    }));
    return { data: normalizedData, isMultiKey: false, valueKeys: ['value'] };
  }
  
  // Check if first item has series property (multiple series)
  if (data[0]?.series && Array.isArray(data[0].series)) {
    // Multi-series data - flatten for simple charts
    const normalizedData = data.flatMap((seriesItem: any) => 
      seriesItem.series.map((point: any) => ({
        name: point.name || point.label || point.x,
        value: point.value ?? point.y ?? 0,
        series: seriesItem.name,
        ...point
      }))
    );
    return { data: normalizedData, isMultiKey: false, valueKeys: ['value'] };
  }
  
  // Check for multi-key data (e.g., { name: "Year 1", Implementation: 70000, Infrastructure: 100000 })
  const firstItem = data[0];
  const numericKeys = Object.keys(firstItem).filter(key => 
    key !== 'name' && key !== 'label' && key !== 'category' && 
    typeof firstItem[key] === 'number'
  );
  
  if (numericKeys.length > 1 || (numericKeys.length === 1 && numericKeys[0] !== 'value')) {
    // Multi-key data - keep as-is but ensure name exists
    const normalizedData = data.map((item: any) => ({
      name: item.name || item.label || item.category || 'Unknown',
      ...item
    }));
    return { data: normalizedData, isMultiKey: numericKeys.length > 1, valueKeys: numericKeys };
  }
  
  // Standard format - ensure name and value exist
  const normalizedData = data.map((item: any) => {
    // Try to find a numeric value if 'value' doesn't exist
    let valueToUse = item.value ?? item.y ?? 0;
    if (valueToUse === 0 || valueToUse === undefined) {
      // Look for any numeric key that could be the value
      for (const key of Object.keys(item)) {
        if (key !== 'name' && key !== 'label' && key !== 'category' && typeof item[key] === 'number') {
          valueToUse = item[key];
          break;
        }
      }
    }
    return {
      name: item.name || item.label || item.category || 'Unknown',
      value: valueToUse,
      ...item
    };
  });
  
  return { data: normalizedData, isMultiKey: false, valueKeys: ['value'] };
}

// Chart Renderer Component
function ChartRenderer({ chart }: { chart: ChartData }) {
  if (!chart || !chart.data || !Array.isArray(chart.data) || chart.data.length === 0) {
    return null;
  }

  const { data: normalizedData, isMultiKey, valueKeys } = normalizeChartData(chart.data);

  const renderChart = () => {
    switch (chart.chartType?.toLowerCase()) {
      case "bar":
      case "barchart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={normalizedData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" className="text-xs fill-muted-foreground" />
              <YAxis className="text-xs fill-muted-foreground" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px"
                }} 
              />
              {isMultiKey ? (
                <>
                  <Legend />
                  {valueKeys.map((key, i) => (
                    <Bar key={key} dataKey={key} fill={CHART_COLORS[i % CHART_COLORS.length]} radius={[4, 4, 0, 0]} />
                  ))}
                </>
              ) : (
                <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
              )}
            </BarChart>
          </ResponsiveContainer>
        );

      case "pie":
      case "piechart":
        return (
          <ResponsiveContainer width="100%" height={380}>
            <PieChart>
              <Pie
                data={normalizedData}
                cx="50%"
                cy="45%"
                labelLine={true}
                outerRadius={90}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              >
                {normalizedData.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend wrapperStyle={{ paddingTop: '20px' }} />
            </PieChart>
          </ResponsiveContainer>
        );

      case "line":
      case "linechart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={normalizedData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" className="text-xs fill-muted-foreground" />
              <YAxis className="text-xs fill-muted-foreground" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))" 
                }} 
              />
              {isMultiKey ? (
                <>
                  <Legend />
                  {valueKeys.map((key, i) => (
                    <Line key={key} type="monotone" dataKey={key} stroke={CHART_COLORS[i % CHART_COLORS.length]} strokeWidth={2} />
                  ))}
                </>
              ) : (
                <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} />
              )}
            </LineChart>
          </ResponsiveContainer>
        );

      case "area":
      case "areachart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={normalizedData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" className="text-xs fill-muted-foreground" />
              <YAxis className="text-xs fill-muted-foreground" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))" 
                }} 
              />
              {isMultiKey ? (
                <>
                  <Legend />
                  {valueKeys.map((key, i) => (
                    <Area 
                      key={key} 
                      type="monotone" 
                      dataKey={key} 
                      stroke={CHART_COLORS[i % CHART_COLORS.length]} 
                      fill={CHART_COLORS[i % CHART_COLORS.length]} 
                      fillOpacity={0.3}
                      stackId="1"
                    />
                  ))}
                </>
              ) : (
                <Area type="monotone" dataKey="value" stroke={CHART_COLORS[0]} fill={CHART_COLORS[0]} fillOpacity={0.3} />
              )}
            </AreaChart>
          </ResponsiveContainer>
        );

      case "radar":
      case "radarchart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={normalizedData}>
              <PolarGrid />
              <PolarAngleAxis dataKey="name" className="text-xs fill-muted-foreground" />
              <PolarRadiusAxis />
              <Radar
                name="Score"
                dataKey="value"
                stroke={CHART_COLORS[0]}
                fill={CHART_COLORS[0]}
                fillOpacity={0.5}
              />
              <Tooltip />
            </RadarChart>
          </ResponsiveContainer>
        );

      default:
        // Default to bar chart
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={normalizedData}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" className="text-xs fill-muted-foreground" />
              <YAxis className="text-xs fill-muted-foreground" />
              <Tooltip />
              <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );
    }
  };

  return (
    <Card className="my-4">
      {chart.title && (
        <CardHeader className="pb-2">
          <CardTitle className="text-base">{chart.title}</CardTitle>
        </CardHeader>
      )}
      <CardContent>{renderChart()}</CardContent>
    </Card>
  );
}

// Normalize TechFitMap data (handle Gemini format with points and 0-10 scale)
function normalizeTechFitMapData(data: any): any[] {
  const rawData = data?.points || data?.data || data;
  if (!Array.isArray(rawData)) return [];
  
  return rawData.map((item: any) => {
    const x = item.x ?? item.customerProof ?? 0;
    const y = item.y ?? item.executionStrength ?? 0;
    // Scale from 0-10 to 0-100 if values are in 0-10 range
    const needsScaling = x <= 10 && y <= 10;
    return {
      vendor: item.vendor || item.name || item.label || 'Unknown',
      x: needsScaling ? x * 10 : x,
      y: needsScaling ? y * 10 : y,
    };
  });
}

// Normalize ValueMap data (handle x/y/value format)
function normalizeValueMapData(data: any): any[] {
  const rawData = data?.points || data?.data || data;
  if (!Array.isArray(rawData)) return [];
  
  return rawData.map((item: any) => ({
    name: item.name || item.label || item.vendor || 'Unknown',
    ease: item.ease ?? item.x ?? 0,
    impact: item.impact ?? item.y ?? 0,
    traction: item.traction ?? item.value ?? 0,
  }));
}

// Custom Chart Renderer for specialized charts
function CustomChartRenderer({ chart }: { chart: ChartData }) {
  const chartType = chart.chartType?.toLowerCase();
  
  switch (chartType) {
    case 'techfitmap': {
      const normalizedData = normalizeTechFitMapData(chart);
      const xLabel = (chart as any).xAxis?.label || (chart as any).xLabel;
      const yLabel = (chart as any).yAxis?.label || (chart as any).yLabel;
      return <TechFitMapWithExplanation data={normalizedData} xLabel={xLabel} yLabel={yLabel} showExplanation={false} />;
    }
    case 'signalcurve':
      return <SignalCurveWithExplanation data={chart.data || []} theme="Technology" showExplanation={false} />;
    case 'valuemap': {
      const normalizedData = normalizeValueMapData(chart);
      const xLabel = (chart as any).xAxis?.label || (chart as any).xLabel;
      const yLabel = (chart as any).yAxis?.label || (chart as any).yLabel;
      return <ValueMapWithExplanation data={normalizedData} xLabel={xLabel} yLabel={yLabel} showExplanation={false} />;
    }
    case 'signalhorizon':
      return <SignalHorizonWithExplanation data={chart.data || []} showExplanation={false} />;
    case 'featureprioritygrid':
      return <FeaturePriorityGridWithExplanation data={chart.data || []} showExplanation={false} />;
    case 'adoptioncurves':
    case 'adoptioncurve':
      // AdoptionCurves expects 'analysis' prop with specific structure
      if (chart.data && typeof chart.data === 'object' && !Array.isArray(chart.data)) {
        return <AdoptionCurves analysis={chart.data as any} />;
      }
      return null;
    default:
      return null;
  }
}

// Check if chart type is a custom visualization
function isCustomChartType(chartType: string): boolean {
  const customTypes = ['techfitmap', 'signalcurve', 'valuemap', 'signalhorizon', 'featureprioritygrid', 'adoptioncurves', 'adoptioncurve'];
  return customTypes.includes(chartType?.toLowerCase() || '');
}

// Section Renderer Component - wrapped in premium bento card with enhanced headings
function SectionRenderer({ section, index }: { section: ComparisonSection; index: number }) {
  // Extract section number if present (e.g., "1. Core Architecture" -> 1)
  const titleText = section.title || '';
  const sectionNumberMatch = titleText.match(/^(\d+)\.\s*/);
  const sectionNumber = sectionNumberMatch ? parseInt(sectionNumberMatch[1]) : null;
  const titleWithoutNumber = sectionNumber ? titleText.replace(/^\d+\.\s*/, '') : titleText;
  
  // Choose gradient colors based on section number for visual variety
  const gradientVariants = [
    { bg: 'from-violet-500/20 via-purple-500/10 to-transparent', accent: 'from-violet-500 to-purple-600' },
    { bg: 'from-blue-500/20 via-cyan-500/10 to-transparent', accent: 'from-blue-500 to-cyan-600' },
    { bg: 'from-emerald-500/20 via-teal-500/10 to-transparent', accent: 'from-emerald-500 to-teal-600' },
    { bg: 'from-amber-500/20 via-orange-500/10 to-transparent', accent: 'from-amber-500 to-orange-600' },
    { bg: 'from-rose-500/20 via-pink-500/10 to-transparent', accent: 'from-rose-500 to-pink-600' },
    { bg: 'from-indigo-500/20 via-blue-500/10 to-transparent', accent: 'from-indigo-500 to-blue-600' },
    { bg: 'from-teal-500/20 via-emerald-500/10 to-transparent', accent: 'from-teal-500 to-emerald-600' },
    { bg: 'from-fuchsia-500/20 via-purple-500/10 to-transparent', accent: 'from-fuchsia-500 to-purple-600' },
    { bg: 'from-sky-500/20 via-blue-500/10 to-transparent', accent: 'from-sky-500 to-blue-600' },
  ];
  
  const variantIndex = sectionNumber ? (sectionNumber - 1) % gradientVariants.length : index % gradientVariants.length;
  const { bg: bgGradient, accent: accentGradient } = gradientVariants[variantIndex];

  return (
    <Card className="rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border-0 overflow-hidden">
      <CardHeader className={`relative bg-gradient-to-r ${bgGradient} border-b border-border/20 py-6`}>
        {/* Decorative background pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
        
        <div className="relative flex items-start gap-4">
          {/* Section number badge */}
          {sectionNumber && (
            <div className={`flex-shrink-0 w-12 h-12 rounded-xl bg-gradient-to-br ${accentGradient} flex items-center justify-center shadow-lg`}>
              <span className="text-white font-bold text-lg">{sectionNumber}</span>
            </div>
          )}
          
          <div className="flex-1 min-w-0">
            <CardTitle className="text-2xl font-bold tracking-tight text-foreground">
              {titleWithoutNumber}
            </CardTitle>
            
            {/* Animated underline accent */}
            <div className="mt-3 flex items-center gap-2">
              <div className={`h-1 w-20 rounded-full bg-gradient-to-r ${accentGradient}`} />
              <div className={`h-1 w-8 rounded-full bg-gradient-to-r ${accentGradient} opacity-60`} />
              <div className={`h-1 w-3 rounded-full bg-gradient-to-r ${accentGradient} opacity-30`} />
            </div>
          </div>
        </div>
      </CardHeader>
      <CardContent className="pt-6 text-base leading-relaxed text-foreground/90">
        {/* Render content with markdown support */}
        {section.content && (
          <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground prose-headings:text-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {formatMarkdownWithParagraphs(section.content)}
            </ReactMarkdown>
          </div>
        )}

        {/* Render charts - single column */}
        {section.charts && section.charts.length > 0 && (
          <div className="space-y-8 mt-6">
            {section.charts.map((chart, chartIndex) => (
              isCustomChartType(chart.chartType) 
                ? <CustomChartRenderer key={chartIndex} chart={chart} />
                : <ChartRenderer key={chartIndex} chart={chart} />
            ))}
          </div>
        )}

        {/* Render subsections */}
        {section.subsections && section.subsections.length > 0 && (
          <div className="space-y-6 mt-6">
            {section.subsections.map((subsection, subIndex) => (
              <div key={subIndex} className="p-4 rounded-lg bg-muted/20 border border-border/30">
                <h3 className="text-lg font-medium text-foreground mb-4">{subsection.title}</h3>
                {subsection.content && (
                  <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {formatMarkdownWithParagraphs(subsection.content)}
                    </ReactMarkdown>
                  </div>
                )}
                {subsection.charts && subsection.charts.length > 0 && (
                  <div className="space-y-8 mt-4">
                    {subsection.charts.map((chart, chartIndex) => (
                      isCustomChartType(chart.chartType) 
                        ? <CustomChartRenderer key={chartIndex} chart={chart} />
                        : <ChartRenderer key={chartIndex} chart={chart} />
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// Partners Section Component
function PartnersSection({ partners }: { partners: Record<string, Partner[]> | Partner[] }) {
  const partnersList = Array.isArray(partners) 
    ? partners 
    : Object.values(partners).flat();

  if (!partnersList.length) return null;

  return (
    <Card>
      <CardHeader>
        <CardTitle>Partners & Vendors</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {partnersList.map((partner, index) => (
            <div 
              key={index} 
              className="p-4 border rounded-lg bg-card hover:bg-accent/50 transition-colors"
            >
              <div className="flex items-center justify-between mb-2">
                <h4 className="font-medium text-foreground">{partner.name}</h4>
                {partner.tier && (
                  <Badge variant="secondary">{partner.tier}</Badge>
                )}
              </div>
              {partner.description && (
                <p className="text-sm text-muted-foreground mb-2">{partner.description}</p>
              )}
              {partner.relevance && (
                <p className="text-xs text-muted-foreground italic">{partner.relevance}</p>
              )}
              {partner.website && (
                <a 
                  href={partner.website} 
                  target="_blank" 
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline mt-2 inline-block"
                >
                  Visit website →
                </a>
              )}
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}

// Innovation Analysis Component - supports both legacy format and new models format
function InnovationAnalysisSection({ data }: { data: InnovationAnalysis }) {
  const hasLegacyFormat = data.summary || data.opportunities || data.risks || data.recommendations;
  const hasModels = data.models && Array.isArray(data.models) && data.models.length > 0;
  
  // If no content at all, don't render
  if (!hasLegacyFormat && !hasModels) return null;
  
  return (
    <Card>
      <CardHeader>
        <CardTitle>Innovation Analysis</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {data.summary && (
          <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {formatMarkdownWithParagraphs(data.summary)}
            </ReactMarkdown>
          </div>
        )}

        {data.opportunities && data.opportunities.length > 0 && (
          <div>
            <h4 className="font-medium text-foreground mb-2">Opportunities</h4>
            <ul className="list-disc list-inside space-y-1">
              {data.opportunities.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground">{item}</li>
              ))}
            </ul>
          </div>
        )}

        {data.risks && data.risks.length > 0 && (
          <div>
            <h4 className="font-medium text-foreground mb-2">Risks</h4>
            <ul className="list-disc list-inside space-y-1">
              {data.risks.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground">{item}</li>
              ))}
            </ul>
          </div>
        )}

        {data.recommendations && data.recommendations.length > 0 && (
          <div>
            <h4 className="font-medium text-foreground mb-2">Recommendations</h4>
            <ul className="list-disc list-inside space-y-1">
              {data.recommendations.map((item, i) => (
                <li key={i} className="text-sm text-muted-foreground">{item}</li>
              ))}
            </ul>
          </div>
        )}
        
        {/* Render models/charts if present */}
        {hasModels && (
          <div className="space-y-6 mt-6">
            {data.models!.map((model, index) => {
              // If model has a component property, try to render as chart
              if (model.component) {
                const chartData: ChartData = {
                  chartType: model.component.toLowerCase().replace('chart', ''),
                  title: model.title || model.name,
                  data: model.data || model.props?.data
                };
                
                if (isCustomChartType(chartData.chartType)) {
                  return <CustomChartRenderer key={index} chart={chartData} />;
                }
                return <ChartRenderer key={index} chart={chartData} />;
              }
              
              // If model is a string, render as text
              if (typeof model === 'string') {
                return (
                  <div key={index} className="text-sm text-muted-foreground">
                    {model}
                  </div>
                );
              }
              
              return null;
            })}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export function ComparisonReportRenderer({ data }: ComparisonReportRendererProps) {
  const title = data.reportTitle || data.title || "Comparison Report";
  // Filter out executive summary sections to avoid duplication (we render it separately)
  const sections = (data.sections || []).filter(
    (section) => !section.title?.toLowerCase().includes('executive summary')
  );
  const summary = data.summary || data.executive_summary;

  // Extract custom visualizations from data if present
  const techFitMapData = (data as any).techFitMap || (data as any).tech_fit_map;
  const signalCurveData = (data as any).signalCurve || (data as any).signal_curve;
  const signalHorizonData = (data as any).signalHorizon || (data as any).signal_horizon;
  const valueMapData = (data as any).valueMap || (data as any).value_map;
  const adoptionCurvesData = (data as any).adoptionCurves || (data as any).adoption_curves;
  const featurePriorityData = (data as any).featurePriorityGrid || (data as any).feature_priority_grid;
  const capabilityLadderData = (data as any).capabilityLadder || (data as any).capability_ladder;

  return (
    <div className="max-w-4xl mx-auto px-4 space-y-12">
      {/* Report Title is rendered by the parent page - no duplicate needed */}

      {/* Executive Summary */}
      {summary && (
        <Card className="rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20 overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-primary/5 via-primary/3 to-transparent border-b border-border/30 pb-4">
            <CardTitle>Executive Summary</CardTitle>
          </CardHeader>
          <CardContent className="pt-6 text-base leading-relaxed text-foreground/90">
            <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{formatMarkdownWithParagraphs(summary)}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Custom Visualizations Section - single column */}
      {(techFitMapData || signalCurveData || signalHorizonData || valueMapData || adoptionCurvesData || featurePriorityData || capabilityLadderData) && (
        <Card className="rounded-xl shadow-lg border border-border/50 bg-gradient-to-br from-card via-card to-muted/20 overflow-hidden">
          <CardHeader className="bg-gradient-to-r from-primary/5 via-primary/3 to-transparent border-b border-border/30 pb-4">
            <CardTitle className="text-xl font-semibold text-foreground">Analysis Visualisations</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="space-y-8">
              {techFitMapData && Array.isArray(techFitMapData) && techFitMapData.length > 0 && (
                <TechFitMapWithExplanation data={normalizeTechFitMapData({ data: techFitMapData })} showExplanation={true} />
              )}
              {signalCurveData && Array.isArray(signalCurveData) && signalCurveData.length > 0 && (
                <SignalCurveWithExplanation data={signalCurveData} theme="Technology" showExplanation={true} />
              )}
              {signalHorizonData && Array.isArray(signalHorizonData) && signalHorizonData.length > 0 && (
                <SignalHorizonWithExplanation data={signalHorizonData} showExplanation={true} />
              )}
              {valueMapData && Array.isArray(valueMapData) && valueMapData.length > 0 && (
                <ValueMapWithExplanation data={normalizeValueMapData({ data: valueMapData })} showExplanation={true} />
              )}
              {adoptionCurvesData && typeof adoptionCurvesData === 'object' && !Array.isArray(adoptionCurvesData) && (
                <AdoptionCurves analysis={adoptionCurvesData as any} />
              )}
              {featurePriorityData && Array.isArray(featurePriorityData) && featurePriorityData.length > 0 && (
                <FeaturePriorityGridWithExplanation data={featurePriorityData} showExplanation={true} />
              )}
              {capabilityLadderData && Array.isArray(capabilityLadderData) && capabilityLadderData.length > 0 && (
                <CapabilityLadderWithExplanation data={capabilityLadderData} title="Capability Maturity" showExplanation={true} />
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Render all sections */}
      {sections.length > 0 ? (
        <div className="space-y-12">
          {sections.map((section, index) => (
            <SectionRenderer key={index} section={section} index={index} />
          ))}
        </div>
      ) : (
        <Card>
          <CardContent className="py-8 text-center text-muted-foreground">
            No sections available in this report.
          </CardContent>
        </Card>
      )}

      {/* Partners Section */}
      {data.partners && (
        <PartnersSection partners={data.partners} />
      )}

      {/* Innovation Analysis */}
      {data.innovation_analysis && (
        <InnovationAnalysisSection data={data.innovation_analysis} />
      )}
    </div>
  );
}
