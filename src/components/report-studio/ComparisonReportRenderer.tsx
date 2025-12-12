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
} from "recharts";

// Import custom chart components
import { TechFitMapWithExplanation } from "./TechFitMapWithExplanation";
import { SignalCurveWithExplanation } from "./SignalCurveWithExplanation";
import { ValueMapWithExplanation } from "./ValueMapWithExplanation";
import { SignalHorizonWithExplanation } from "./SignalHorizonWithExplanation";
import { FeaturePriorityGridWithExplanation } from "./FeaturePriorityGridWithExplanation";
import { AdoptionCurves } from "./AdoptionCurves";

// Utility function to format markdown content with proper paragraph breaks
function formatMarkdownWithParagraphs(text: unknown): string {
  // Guard against non-string values (objects, arrays, undefined, null)
  if (!text || typeof text !== 'string') return '';
  
  // If text already has double newlines, it's already formatted
  if (text.includes('\n\n')) {
    return text;
  }
  
  // Split by sentences and group into paragraphs (every 2-3 sentences)
  const sentences = text.split(/(?<=[.!?])\s+/);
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
}

interface ComparisonReportData {
  reportTitle?: string;
  title?: string;
  sections?: ComparisonSection[];
  partners?: Record<string, Partner[]> | Partner[];
  innovation_analysis?: InnovationAnalysis;
  summary?: string;
  executive_summary?: string;
  meta?: {
    generatedAt?: string;
    subject?: string;
    [key: string]: any;
  };
}

interface ComparisonReportRendererProps {
  data: ComparisonReportData;
}

// Chart Renderer Component
function ChartRenderer({ chart }: { chart: ChartData }) {
  if (!chart || !chart.data || !Array.isArray(chart.data) || chart.data.length === 0) {
    return null;
  }

  const renderChart = () => {
    switch (chart.chartType?.toLowerCase()) {
      case "bar":
      case "barchart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={chart.data}>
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
              <Bar dataKey="value" fill={CHART_COLORS[0]} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        );

      case "pie":
      case "piechart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={chart.data || []}
                cx="50%"
                cy="50%"
                labelLine={false}
                outerRadius={100}
                fill="#8884d8"
                dataKey="value"
                label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
              >
                {(chart.data || []).map((_, index) => (
                  <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                ))}
              </Pie>
              <Tooltip />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );

      case "line":
      case "linechart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={chart.data}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
              <XAxis dataKey="name" className="text-xs fill-muted-foreground" />
              <YAxis className="text-xs fill-muted-foreground" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: "hsl(var(--card))", 
                  border: "1px solid hsl(var(--border))" 
                }} 
              />
              <Line type="monotone" dataKey="value" stroke={CHART_COLORS[0]} strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        );

      case "radar":
      case "radarchart":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart cx="50%" cy="50%" outerRadius="80%" data={chart.data}>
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
            <BarChart data={chart.data}>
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

// Custom Chart Renderer for specialized charts
function CustomChartRenderer({ chart }: { chart: ChartData }) {
  const chartType = chart.chartType?.toLowerCase();
  
  switch (chartType) {
    case 'techfitmap':
      return <TechFitMapWithExplanation data={chart.data || []} showExplanation={false} />;
    case 'signalcurve':
      return <SignalCurveWithExplanation data={chart.data || []} theme="Technology" showExplanation={false} />;
    case 'valuemap':
      return <ValueMapWithExplanation data={chart.data || []} showExplanation={false} />;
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

// Section Renderer Component - wrapped in bento card
function SectionRenderer({ section, index }: { section: ComparisonSection; index: number }) {
  return (
    <Card className="overflow-hidden">
      <CardHeader className="bg-muted/30 border-b">
        <CardTitle className="text-xl">{section.title}</CardTitle>
      </CardHeader>
      <CardContent className="pt-6">
        {/* Render content with markdown support */}
        {section.content && (
          <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground prose-headings:text-foreground">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {formatMarkdownWithParagraphs(section.content)}
            </ReactMarkdown>
          </div>
        )}

        {/* Render charts */}
        {section.charts && section.charts.length > 0 && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-6">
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
              <div key={subIndex} className="p-4 rounded-lg bg-muted/20 border">
                <h3 className="text-lg font-medium text-foreground mb-4">{subsection.title}</h3>
                {subsection.content && (
                  <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {formatMarkdownWithParagraphs(subsection.content)}
                    </ReactMarkdown>
                  </div>
                )}
                {subsection.charts && subsection.charts.length > 0 && (
                  <div className="grid grid-cols-1 gap-6 mt-4">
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

// Innovation Analysis Component
function InnovationAnalysisSection({ data }: { data: InnovationAnalysis }) {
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
  const valueMapData = (data as any).valueMap || (data as any).value_map;
  const adoptionCurvesData = (data as any).adoptionCurves || (data as any).adoption_curves;
  const featurePriorityData = (data as any).featurePriorityGrid || (data as any).feature_priority_grid;

  return (
    <div className="space-y-10">
      {/* Report Title */}
      <div className="space-y-3">
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        {data.meta?.generatedAt && (
          <p className="text-sm text-muted-foreground">
            Generated: {new Date(data.meta.generatedAt).toLocaleDateString()}
          </p>
        )}
      </div>

      {/* Executive Summary */}
      {summary && (
        <Card className="bg-accent/30 overflow-hidden">
          <CardHeader className="bg-primary/10 border-b">
            <CardTitle>Executive Summary</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{formatMarkdownWithParagraphs(summary)}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Custom Visualizations Section */}
      {(techFitMapData || signalCurveData || valueMapData || adoptionCurvesData || featurePriorityData) && (
        <Card className="overflow-hidden">
          <CardHeader className="bg-muted/30 border-b">
            <CardTitle className="text-xl">Analysis Visualisations</CardTitle>
          </CardHeader>
          <CardContent className="pt-6">
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
              {techFitMapData && Array.isArray(techFitMapData) && techFitMapData.length > 0 && (
                <TechFitMapWithExplanation data={techFitMapData} showExplanation={true} />
              )}
              {signalCurveData && Array.isArray(signalCurveData) && signalCurveData.length > 0 && (
                <SignalCurveWithExplanation data={signalCurveData} theme="Technology" showExplanation={true} />
              )}
              {valueMapData && Array.isArray(valueMapData) && valueMapData.length > 0 && (
                <ValueMapWithExplanation data={valueMapData} showExplanation={true} />
              )}
              {adoptionCurvesData && typeof adoptionCurvesData === 'object' && !Array.isArray(adoptionCurvesData) && (
                <AdoptionCurves analysis={adoptionCurvesData as any} />
              )}
              {featurePriorityData && Array.isArray(featurePriorityData) && featurePriorityData.length > 0 && (
                <FeaturePriorityGridWithExplanation data={featurePriorityData} showExplanation={true} />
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
