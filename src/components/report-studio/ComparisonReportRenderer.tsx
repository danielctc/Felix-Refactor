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

// Chart color palette
const CHART_COLORS = [
  "hsl(var(--primary))",
  "hsl(var(--chart-2))",
  "hsl(var(--chart-3))",
  "hsl(var(--chart-4))",
  "hsl(var(--chart-5))",
  "#8884d8",
  "#82ca9d",
  "#ffc658",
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

// Section Renderer Component
function SectionRenderer({ section, index }: { section: ComparisonSection; index: number }) {
  return (
    <section className="space-y-4">
      <h2 className="text-2xl font-semibold text-foreground border-b pb-2">
        {section.title}
      </h2>
      
      {/* Render markdown content */}
      <div className="prose prose-sm dark:prose-invert max-w-none prose-table:w-full prose-table:border-collapse prose-th:bg-muted prose-th:p-3 prose-th:text-left prose-th:font-semibold prose-th:border prose-th:border-border prose-td:p-3 prose-td:border prose-td:border-border prose-tr:border-b prose-tr:border-border">
        <ReactMarkdown remarkPlugins={[remarkGfm]}>
          {section.content || ""}
        </ReactMarkdown>
      </div>

      {/* Render charts */}
      {section.charts && section.charts.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mt-4">
          {section.charts.map((chart, chartIndex) => (
            <ChartRenderer key={chartIndex} chart={chart} />
          ))}
        </div>
      )}

      {/* Render subsections */}
      {section.subsections && section.subsections.length > 0 && (
        <div className="space-y-6 pl-4 border-l-2 border-muted">
          {section.subsections.map((subsection, subIndex) => (
            <div key={subIndex} className="space-y-2">
              <h3 className="text-lg font-medium text-foreground">{subsection.title}</h3>
              <div className="prose prose-sm dark:prose-invert max-w-none prose-table:w-full prose-table:border-collapse prose-th:bg-muted prose-th:p-3 prose-th:text-left prose-th:font-semibold prose-th:border prose-th:border-border prose-td:p-3 prose-td:border prose-td:border-border">
                <ReactMarkdown remarkPlugins={[remarkGfm]}>
                  {subsection.content || ""}
                </ReactMarkdown>
              </div>
              {subsection.charts && subsection.charts.length > 0 && (
                <div className="grid grid-cols-1 gap-4 mt-2">
                  {subsection.charts.map((chart, chartIndex) => (
                    <ChartRenderer key={chartIndex} chart={chart} />
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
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
          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>{data.summary}</ReactMarkdown>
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
  const sections = data.sections || [];
  const summary = data.summary || data.executive_summary;

  return (
    <div className="space-y-8">
      {/* Report Title */}
      <div className="space-y-2">
        <h1 className="text-3xl font-bold text-foreground">{title}</h1>
        {data.meta?.generatedAt && (
          <p className="text-sm text-muted-foreground">
            Generated: {new Date(data.meta.generatedAt).toLocaleDateString()}
          </p>
        )}
      </div>

      {/* Executive Summary */}
      {summary && (
        <Card className="bg-accent/30">
          <CardHeader>
            <CardTitle>Executive Summary</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm dark:prose-invert max-w-none">
              <ReactMarkdown remarkPlugins={[remarkGfm]}>{summary}</ReactMarkdown>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Render all sections */}
      {sections.length > 0 ? (
        <div className="space-y-10">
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
