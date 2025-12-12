/**
 * ThesysRenderer - Universal component renderer for Thesys/C1 reports
 * 
 * Supports ALL Thesys component library elements:
 * 
 * Display Information:
 * - TextContent, Callout, Img, TagBlock, List, ListBlock, Table, Card, Accordion, Steps, Carousel, CodeBlock, Tabs
 * 
 * Data Visualization:
 * - LineChart, AreaChart, BarChart, PieChart, RadarChart, RadialChart, MiniChart (V1 & V2)
 * 
 * Form Elements:
 * - Input, Select, RadioGroup, Checkbox, Toggle, Slider, DatePicker, TimePicker, FileUpload
 * 
 * Triggers:
 * - Button, FollowupBlock, SwitchGroup, ToggleGroup
 * 
 * Layout:
 * - Header, MiniCardBlock, MiniCard, SectionBlock, Layout, Grid, Divider
 * 
 * Other:
 * - Icon, DataTile, Stats, ProfileTile, InlineHeader
 */

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { SupportingEvidenceCard } from "./SupportingEvidenceCard";
import { SocialSentimentCard } from "./SocialSentimentCard";
import { CommunityActivityCard } from "./CommunityActivityCard";
import { CostBreakdownCard } from "./CostBreakdownCard";
import { AnalystOpinionBlock } from "./AnalystOpinionBlock";
import { ComparisonGrid } from "./ComparisonGrid";
import { RadialProgressChart } from "./RadialProgressChart";
import { GanttChart } from "./GanttChart";
import { InteractiveGanttChart } from "./InteractiveGanttChart";
import { DemoAvailabilityCard } from "@/features/dashboards/c1/components/DemoAvailabilityCard";
import { TechFitMapWithExplanation } from "./TechFitMapWithExplanation";
import { SignalCurveWithExplanation } from "./SignalCurveWithExplanation";
import { ValueMapWithExplanation } from "./ValueMapWithExplanation";
import { CapabilityLadderWithExplanation } from "./CapabilityLadderWithExplanation";
import { FeaturePriorityGridWithExplanation } from "./FeaturePriorityGridWithExplanation";
import { SignalHorizonWithExplanation } from "./SignalHorizonWithExplanation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import * as Icons from "lucide-react";
import { Play, ListOrdered, Settings, ExternalLink, Calendar, CheckCircle } from 'lucide-react';
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, RadarChart, Radar, RadialBar, RadialBarChart,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell
} from "recharts";
import { formatCurrency, convertToGBPCurrency } from "@/lib/i18n/formatting";
import { SmartGrid } from "@/components/report-studio/SmartGrid";
import { hasComponentContent, filterEmptySections } from "@/lib/report-validation";
import { 
  Carousel, 
  CarouselContent, 
  CarouselItem, 
  CarouselNext, 
  CarouselPrevious 
} from "@/components/ui/carousel";
import { AdoptionCurves } from "@/components/report-studio/AdoptionCurves";

import { useState, useMemo } from "react";

// Text truncation component for long markdown blocks
function TruncatedMarkdown({ markdown, characterLimit = 600 }: { markdown: string; characterLimit?: number }) {
  const [isExpanded, setIsExpanded] = useState(false);
  // Normalize escape sequences before processing
  const normalizedMarkdown = markdown?.replace(/\\n/g, '\n').replace(/\\\*/g, '*') || '';
  const shouldTruncate = normalizedMarkdown.length > characterLimit;
  const displayMarkdown = shouldTruncate && !isExpanded 
    ? normalizedMarkdown.substring(0, characterLimit) + '...' 
    : normalizedMarkdown;

  return (
    <>
      <ReactMarkdown
        components={{
          h1: ({ children }) => (
            <div className="flex mb-8">
              <div className="inline-block rounded-full p-[1px]" style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))' }}>
                <div className="rounded-full bg-background px-3 py-1">
                  <h1 className="text-xs font-medium text-foreground m-0 uppercase tracking-wide">{children}</h1>
                </div>
              </div>
            </div>
          ),
          h2: ({ children }) => (
            <div className="flex mb-8">
              <div className="inline-block rounded-full p-[1px]" style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))' }}>
                <div className="rounded-full bg-background px-3 py-1">
                  <h2 className="text-xs font-medium text-foreground m-0 uppercase tracking-wide">{children}</h2>
                </div>
              </div>
            </div>
          ),
          h3: ({ children }) => (
            <div className="flex mb-8">
              <div className="inline-block rounded-full p-[1px]" style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))' }}>
                <div className="rounded-full bg-background px-3 py-1">
                  <h3 className="text-xs font-medium text-foreground m-0 uppercase tracking-wide">{children}</h3>
                </div>
              </div>
            </div>
          ),
        }}
      >{displayMarkdown}</ReactMarkdown>
      {shouldTruncate && (
        <Button
          variant="link"
          size="sm"
          onClick={() => setIsExpanded(!isExpanded)}
          className="mt-2 p-0 h-auto font-medium text-primary hover:text-primary/80"
        >
          {isExpanded ? 'Show less' : 'Read more'}
        </Button>
      )}
    </>
  );
}

// ============================================================================
// Types
// ============================================================================

interface ThesysComponent {
  component: string;
  props?: Record<string, any>;
}

interface ThesysRendererProps {
  data: {
    component: ThesysComponent;
  } | ThesysComponent[] | {
    _type: string;
    children: any[];
    [key: string]: any;
  };  // Support single object, array of components, and _type format
}

// ============================================================================
// Utilities
// ============================================================================

// Icon name mapping for common cases
const ICON_FALLBACK_MAP: Record<string, keyof typeof Icons> = {
  'pound-sterling': 'PoundSterling',
  'british-pound': 'PoundSterling',
  'dollar-sign': 'DollarSign',
  'trending-up': 'TrendingUp',
  'trending-down': 'TrendingDown',
  'check-circle': 'CheckCircle',
  'x-circle': 'XCircle',
  'help-circle': 'HelpCircle',
  'alert-circle': 'AlertCircle',
  'arrow-up': 'ArrowUp',
  'arrow-down': 'ArrowDown',
  'bar-chart': 'BarChart',
  'line-chart': 'LineChart',
  'pie-chart': 'PieChart',
  'users': 'Users',
  'building': 'Building',
  'calendar': 'Calendar',
  'globe': 'Globe',
  'shield': 'Shield',
  'zap': 'Zap',
  'star': 'Star',
  'heart': 'Heart',
  'thumbs-up': 'ThumbsUp',
  'thumbs-down': 'ThumbsDown',
};

/**
 * Converts kebab-case icon names to PascalCase and retrieves the icon component
 * from lucide-react. Uses fallback map first, then tries conversion.
 */
function getIconComponent(iconName?: string): React.ComponentType<any> | null {
  if (!iconName) return null;
  
  // Check fallback map first
  const mappedIcon = ICON_FALLBACK_MAP[iconName.toLowerCase()];
  if (mappedIcon) {
    return (Icons as any)[mappedIcon] as React.ComponentType<any>;
  }
  
  // Convert kebab-case to PascalCase (e.g., "trending-up" -> "TrendingUp")
  const iconKey = iconName
    .split('-')
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
  
  const IconComponent = (Icons as any)[iconKey];
  
  if (!IconComponent) {
    console.warn(`Icon "${iconName}" (${iconKey}) not found in lucide-react, using default icon`);
  }
  
  return IconComponent || Icons.Circle;
}

/**
 * Transforms V2 chart data format (labels + series) to recharts format
 * Handles both { category: string, values: [] } and { name: string, values: [] } formats
 */
function transformV2Data(chartData: any) {
  // Support both 'series' (original) and 'datasets' (Chart.js/Gemini format)
  const seriesData = chartData.series || chartData.datasets;
  
  if (!chartData.labels || !seriesData) return [];
  
  return chartData.labels.map((label: string, i: number) => {
    const dataPoint: any = { name: label };
    seriesData.forEach((series: any, seriesIndex: number) => {
      // Support 'values' (original), 'data' (Chart.js format)
      const values = series.values || series.data;
      // Support 'category', 'name', or 'label' for series key
      const seriesKey = series.category || series.name || series.label || `Series ${seriesIndex}`;
      dataPoint[seriesKey] = values?.[i] ?? 0;
    });
    return dataPoint;
  });
}

/**
 * Extracts series keys from chart data (handles both category, name, and label)
 */
function getSeriesKeys(chartData: any): string[] {
  // Support both 'series' (original) and 'datasets' (Chart.js/Gemini format)
  const seriesData = chartData.series || chartData.datasets;
  if (!seriesData) return [];
  return seriesData.map((s: any, i: number) => 
    s.category || s.name || s.label || `Series ${i}`
  );
}

/**
 * Client-side chart placement: replaces {{CHART_PLACEHOLDER}} markers
 * with actual chart components from the content tree
 */
function inlineChartPlaceholders(content: any): any {
  if (!content || typeof content !== 'object') {
    console.log('[ChartPlacement] No content to process');
    return content;
  }
  
  console.log('[ChartPlacement] Starting chart placement process');
  
  // Collect all charts from the tree
  const allCharts: any[] = [];
  
  const collectCharts = (node: any): void => {
    if (!node) return;
    
    if (Array.isArray(node)) {
      node.forEach(collectCharts);
      return;
    }
    
    if (typeof node !== 'object') return;
    
    // Support both V1 and V2 chart components
    const chartTypes = [
      'BarChart', 'BarChartV2',
      'LineChart', 'LineChartV2',
      'AreaChart', 'AreaChartV2',
      'PieChart', 'PieChartV2',
      'RadarChart', 'RadarChartV2',
      'RadialChart', 'RadialChartV2'
    ];
    if (node.component && chartTypes.includes(node.component)) {
      // Extract searchable keywords from chart data
      let allKeywords = '';
      const data = node.props?.chartData?.data;
      
      if (Array.isArray(data)) {
        // PieChart format: [{ value, category }]
        const categories = data.map((d: any) => d.category || '').join(' ');
        allKeywords = categories.toLowerCase();
      } else if (data?.labels) {
        // Other charts format: { labels: [], series: [] }
        allKeywords = (data.labels || []).join(' ').toLowerCase();
      }
      
      console.log(`[ChartPlacement] Found chart: ${node.component}, keywords: ${allKeywords.slice(0, 100)}`);
      allCharts.push({ ...node, chartType: node.component, dataKeywords: allKeywords });
    }
    
    if (node.props?.children) {
      collectCharts(node.props.children);
    }
  };
  
  collectCharts(content);
  console.log(`[ChartPlacement] Total charts found: ${allCharts.length}`);
  
  // Now replace placeholders and remove charts from their original positions
  const replaceInNode = (node: any): any => {
    if (!node) return node;
    
    if (Array.isArray(node)) {
      const result: any[] = [];
      for (const child of node) {
        const processed = replaceInNode(child);
        if (Array.isArray(processed)) {
          result.push(...processed);
        } else if (processed !== null) {
          result.push(processed);
        }
      }
      return result;
    }
    
    if (typeof node !== 'object') return node;
    
    // Check all string props for placeholders
    const placeholderRegex = /\{\{CHART_PLACEHOLDER:([^:]+):([^}]+)\}\}/g;
    
    if (node.props) {
      for (const [key, value] of Object.entries(node.props)) {
        if (typeof value === 'string' && value.includes('{{CHART_PLACEHOLDER')) {
          console.log(`[ChartPlacement] Found placeholders in ${node.component}.props.${key}`);
          
          // Replace placeholders in TextContent.textMarkdown
          if (node.component === 'TextContent' && key === 'textMarkdown') {
            const markdown = value;
            const matches: RegExpMatchArray[] = Array.from(markdown.matchAll(placeholderRegex));
            
            if (matches.length > 0) {
              console.log(`[ChartPlacement] Found ${matches.length} placeholders in TextContent`);
              const result: any[] = [];
              let lastIndex = 0;
              
              for (const match of matches) {
                const fullMatch = match[0];
                const chartType = match[1];
                const titlePattern = match[2];
                const matchIndex = match.index || 0;
                
                console.log(`[ChartPlacement] Placeholder: type=${chartType}, title="${titlePattern}"`);
                
                // Add text before placeholder
                if (matchIndex > lastIndex) {
                  const beforeText = markdown.substring(lastIndex, matchIndex).trim();
                  if (beforeText) {
                    result.push({
                      component: 'TextContent',
                      props: { textMarkdown: beforeText }
                    });
                  }
                }
                
                // Find matching chart by type and content
                const titleLower = titlePattern.toLowerCase().trim();
                
                // Normalize chart type from placeholder to match both V1 and V2
                const baseType = chartType.replace(/V2$/, ''); // Remove V2 suffix if present
                const typeVariants = [baseType, `${baseType}V2`]; // Check both variants
                
                // Create search keywords from title
                const titleKeywords = titleLower
                  .replace(/[()]/g, '')
                  .split(/[\s-]+/)
                  .filter(w => w.length > 2);
                
                console.log(`[ChartPlacement]   Looking for: type=${typeVariants.join(' or ')}, keywords=${titleKeywords.join(',')}`);
                
                // Improved chart matching with scoring
                let bestMatch = -1;
                let bestScore = 0;
                
                allCharts.forEach((chart, idx) => {
                  let score = 0;
                  
                  // Type match: 100 points for exact match
                  if (typeVariants.includes(chart.chartType)) {
                    score += 100;
                    
                    // Keyword scoring: up to 50 additional points
                    const keywordScore = titleKeywords.reduce((acc, keyword) => {
                      return acc + (chart.dataKeywords.includes(keyword) ? 1 : 0);
                    }, 0);
                    
                    const keywordBonus = titleKeywords.length > 0 
                      ? (keywordScore / titleKeywords.length) * 50 
                      : 25; // Give some points if no keywords to compare
                    
                    score += keywordBonus;
                    
                    console.log(`[ChartPlacement]     ${chart.chartType}: type_match=100, keyword_bonus=${keywordBonus.toFixed(0)}, total=${score.toFixed(0)}`);
                  }
                  
                  if (score > bestScore) {
                    bestScore = score;
                    bestMatch = idx;
                  }
                });
                
                // Accept match if score is at least 50 (lowered threshold for better matching)
                // If type matches but keywords don't match well, still accept it
                if (bestMatch !== -1 && bestScore >= 50) {
                  const matchedChart = allCharts[bestMatch];
                  console.log(`[ChartPlacement] ✓ Inserting chart: ${matchedChart.component} (score: ${bestScore.toFixed(0)})`);
                  result.push(matchedChart);
                  allCharts.splice(bestMatch, 1); // Remove so it's not reused
                } else {
                  console.warn(`[ChartPlacement] ✗ No chart match for "${titlePattern}" (best score: ${bestScore.toFixed(0)})`);
                  
                  // Add fallback component for missing charts
                  result.push({
                    component: 'Alert',
                    props: {
                      variant: 'default',
                      className: 'my-4 border-yellow-500/50 bg-yellow-500/5',
                      children: [
                        {
                          component: 'AlertTitle',
                          props: { 
                            children: '⚠️ Chart Unavailable',
                            className: 'text-yellow-700 dark:text-yellow-400'
                          }
                        },
                        {
                          component: 'AlertDescription',
                          props: { 
                            children: `The ${chartType} "${titlePattern}" could not be generated. Try regenerating this report with more specific context or select different sections.`,
                            className: 'text-yellow-600 dark:text-yellow-500'
                          }
                        }
                      ]
                    }
                  });
                }
                
                lastIndex = matchIndex + fullMatch.length;
              }
              
              // Add remaining text
              if (lastIndex < markdown.length) {
                const afterText = markdown.substring(lastIndex).trim();
                if (afterText) {
                  result.push({
                    component: 'TextContent',
                    props: { textMarkdown: afterText }
                  });
                }
              }
              
              return result.length > 0 ? result : node;
            }
          }
        }
      }
    }
    
    // Recurse into children
    const newNode = { ...node };
    if (node.props?.children) {
      const processedChildren = replaceInNode(node.props.children);
      newNode.props = { ...node.props, children: processedChildren };
    }
    return newNode;
  };
  
  const result = replaceInNode(content);
  
  if (allCharts.length > 0) {
    console.log(`[ChartPlacement] ${allCharts.length} unmatched charts remain`);
  }
  
  console.log('[ChartPlacement] Process complete');
  return result;
}

// Example/Mock data for charts when no data is provided
const EXAMPLE_LINE_DATA = [
  { name: 'Jan', value: 4000, series2: 2400 },
  { name: 'Feb', value: 3000, series2: 1398 },
  { name: 'Mar', value: 2000, series2: 9800 },
  { name: 'Apr', value: 2780, series2: 3908 },
  { name: 'May', value: 1890, series2: 4800 },
  { name: 'Jun', value: 2390, series2: 3800 },
];

const EXAMPLE_BAR_DATA = [
  { name: 'Product A', value: 4000 },
  { name: 'Product B', value: 3000 },
  { name: 'Product C', value: 2000 },
  { name: 'Product D', value: 2780 },
];

const EXAMPLE_PIE_DATA = [
  { name: 'Category 1', value: 400 },
  { name: 'Category 2', value: 300 },
  { name: 'Category 3', value: 200 },
  { name: 'Category 4', value: 100 },
];

const EXAMPLE_RADAR_DATA = [
  { subject: 'Performance', A: 120, B: 110 },
  { subject: 'Quality', A: 98, B: 130 },
  { subject: 'Speed', A: 86, B: 130 },
  { subject: 'Cost', A: 99, B: 100 },
  { subject: 'Innovation', A: 85, B: 90 },
];

// ============================================================================
// Chart Renderers
// ============================================================================

// Unified chart color palette - classic report colors (blue, green, orange, grey)
const CHART_COLORS = [
  '#4285f4', // Blue (primary)
  '#34a853', // Green
  '#ea8c00', // Orange/Amber
  '#9aa0a6', // Grey
  '#fbbc04', // Yellow
  '#46bdc6', // Teal
  '#7baaf7', // Light blue
  '#f07b72', // Coral
  '#a142f4', // Purple
  '#24c1e0', // Cyan
];

/**
 * Get contextual icon and color for card types
 */
function getCardIconAndColor(title?: string, text?: string, value?: string): {
  IconComponent: React.ComponentType<any>;
  colorClass: string;
} {
  const content = `${title} ${text} ${value || ''}`.toLowerCase();
  
  // Pricing/Cost related
  if (content.includes('pric') || content.includes('cost') || content.includes('£') || content.includes('$')) {
    return { IconComponent: Icons.PoundSterling, colorClass: 'chart-1' };
  }
  
  // Integration related
  if (content.includes('integrat') || content.includes('connect') || content.includes('api')) {
    return { IconComponent: Icons.Puzzle, colorClass: 'chart-2' };
  }
  
  // Ease of use / User experience
  if (content.includes('ease') || content.includes('simple') || content.includes('friendly') || content.includes('intuitive')) {
    return { IconComponent: Icons.Smile, colorClass: 'chart-3' };
  }
  
  // Features / Capabilities
  if (content.includes('feature') || content.includes('capability') || content.includes('function')) {
    return { IconComponent: Icons.CheckCircle, colorClass: 'chart-4' };
  }
  
  // Performance / Speed
  if (content.includes('speed') || content.includes('performance') || content.includes('fast')) {
    return { IconComponent: Icons.Zap, colorClass: 'chart-5' };
  }
  
  // Support / Help
  if (content.includes('support') || content.includes('help') || content.includes('service')) {
    return { IconComponent: Icons.Headphones, colorClass: 'chart-6' };
  }
  
  // Default - use target for general/use-case
  return { IconComponent: Icons.Target, colorClass: 'chart-7' };
}

function renderV2LineChart(comp: ThesysComponent, key: string | number): React.ReactNode {
  const { props = {} } = comp;
  // Support both nested (props.chartData.data) and direct (props.data) formats
  const chartData = props.chartData?.data || props.data;
  
  console.log(`[ThesysRenderer] Rendering LineChartV2 with data:`, JSON.stringify(chartData).slice(0, 200));
  if (!chartData) {
    console.warn(`[ThesysRenderer] No chartData found for LineChartV2`);
    return (
      <Card key={key} className="mb-8 border-dashed border-2 border-muted">
        <CardContent className="py-12 flex flex-col items-center justify-center text-center">
          <div className="text-6xl mb-4 opacity-50">📈</div>
          <h3 className="text-lg font-semibold text-muted-foreground mb-2">Line Chart Data Unavailable</h3>
          <p className="text-sm text-muted-foreground max-w-md">The data for this chart could not be loaded.</p>
        </CardContent>
      </Card>
    );
  }

  // Support both 'series' and 'datasets' format (Gemini uses datasets)
  const seriesData = chartData.series || chartData.datasets || [];
  
  const transformedData = chartData.labels?.map((label: string, i: number) => {
    const dataPoint: any = { name: label };
    seriesData.forEach((series: any) => {
      const seriesKey = series.category || series.name || series.label;
      const values = series.values || series.data;
      dataPoint[seriesKey] = values?.[i];
    });
    return dataPoint;
  }) || [];

  return (
    <Card key={key} className="mb-8 pdf-break-before pdf-no-break">
      {props.chartData?.header && (
        <CardHeader>
          {renderComponent(props.chartData.header, `${key}-header`)}
        </CardHeader>
      )}
      <CardContent className="p-chart pt-chart-top">
          <ResponsiveContainer width="100%" height={500}>
            <LineChart data={transformedData} margin={{ top: 20, right: 30, left: 100, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
            <XAxis 
              dataKey="name" 
              label={{ value: props.xAxisLabel, position: 'insideBottom', offset: -5, fill: 'hsl(var(--foreground))' }}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis 
              label={{ value: props.yAxisLabel, angle: -90, position: 'insideLeft', fill: 'hsl(var(--foreground))' }}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--popover))', 
                border: '1px solid hsl(var(--border))',
                color: 'hsl(var(--popover-foreground))',
                borderRadius: '0.5rem',
                padding: '8px 12px'
              }}
              labelStyle={{ color: 'hsl(var(--popover-foreground))', fontWeight: 600 }}
              itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
            />
            <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
            {seriesData.map((series: any, i: number) => {
              const seriesKey = series.category || series.name || series.label;
              return (
                <Line
                  key={seriesKey}
                  type="monotone"
                  dataKey={seriesKey}
                  stroke={CHART_COLORS[i % CHART_COLORS.length]}
                  strokeWidth={2}
                  dot={{ r: 4 }}
                />
              );
            })}
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function renderV2AreaChart(comp: ThesysComponent, key: string | number): React.ReactNode {
  const { props = {} } = comp;
  // Support both nested (props.chartData.data) and direct (props.data) formats
  const chartData = props.chartData?.data || props.data;
  
  console.log(`[ThesysRenderer] Rendering AreaChartV2 with data:`, JSON.stringify(chartData).slice(0, 200));
  if (!chartData) {
    console.warn(`[ThesysRenderer] No chartData found for AreaChartV2`);
    return (
      <Card key={key} className="mb-8 border-dashed border-2 border-muted">
        <CardContent className="py-12 flex flex-col items-center justify-center text-center">
          <div className="text-6xl mb-4 opacity-50">📊</div>
          <h3 className="text-lg font-semibold text-muted-foreground mb-2">Area Chart Data Unavailable</h3>
          <p className="text-sm text-muted-foreground max-w-md">The data for this chart could not be loaded.</p>
        </CardContent>
      </Card>
    );
  }

  // Support both 'series' and 'datasets' format (Gemini uses datasets)
  const seriesData = chartData.series || chartData.datasets || [];

  const transformedData = chartData.labels?.map((label: string, i: number) => {
    const dataPoint: any = { name: label };
    seriesData.forEach((series: any) => {
      const seriesKey = series.category || series.name || series.label;
      const values = series.values || series.data;
      dataPoint[seriesKey] = values?.[i];
    });
    return dataPoint;
  }) || [];

  return (
    <Card key={key} className="mb-8 pdf-break-before pdf-no-break">
      {props.chartData?.header && (
        <CardHeader>
          {renderComponent(props.chartData.header, `${key}-header`)}
        </CardHeader>
      )}
      <CardContent className="p-chart pt-chart-top">
          <ResponsiveContainer width="100%" height={500}>
            <AreaChart data={transformedData} margin={{ top: 20, right: 30, left: 100, bottom: 60 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
            <XAxis 
              dataKey="name" 
              label={{ value: props.xAxisLabel, position: 'insideBottom', offset: -5, fill: 'hsl(var(--foreground))' }}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <YAxis 
              label={{ value: props.yAxisLabel, angle: -90, position: 'insideLeft', fill: 'hsl(var(--foreground))' }}
              tick={{ fill: 'hsl(var(--muted-foreground))' }}
            />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--popover))', 
                border: '1px solid hsl(var(--border))',
                color: 'hsl(var(--popover-foreground))',
                borderRadius: '0.5rem',
                padding: '8px 12px'
              }}
              labelStyle={{ color: 'hsl(var(--popover-foreground))', fontWeight: 600 }}
              itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
            />
            <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
            {seriesData.map((series: any, i: number) => {
              const seriesKey = series.category || series.name || series.label;
              return (
                <Area
                  key={seriesKey}
                  type="monotone"
                  dataKey={seriesKey}
                  stroke={CHART_COLORS[i % CHART_COLORS.length]}
                  fill={CHART_COLORS[i % CHART_COLORS.length]}
                  fillOpacity={0.6}
                  strokeWidth={2}
                />
              );
            })}
          </AreaChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

function renderV2Chart(comp: ThesysComponent, key: string | number): React.ReactNode {
  const { component, props = {} } = comp;
  // Support both nested (props.chartData.data) and direct (props.data) formats
  const chartData = props.chartData?.data || props.data;

  console.log(`[ThesysRenderer] Rendering ${component} with data:`, JSON.stringify(chartData).slice(0, 200));
  // Handle missing chart data with a styled placeholder
  if (!chartData) {
    console.warn(`[ThesysRenderer] No chartData found for ${component}`);
    return (
      <Card key={key} className="mb-8 border-dashed border-2 border-muted shadow-sm">
        <CardHeader className="pb-2">
          <CardTitle className="text-lg">{props.title || 'Chart'}</CardTitle>
        </CardHeader>
        <CardContent className="py-12 flex flex-col items-center justify-center text-center">
          <div className="text-6xl mb-4 opacity-50">📊</div>
          <h3 className="text-lg font-semibold text-muted-foreground mb-2">Chart Data Unavailable</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            The data for this chart could not be loaded. This may happen if the AI was unable to generate valid data points.
          </p>
        </CardContent>
      </Card>
    );
  }
  
  // Transform object format {labels, series/datasets} to array format for PieChart/RadialChart
  let processedChartData = chartData;
  const isArrayData = Array.isArray(chartData);
  
  if (!isArrayData && (component === 'PieChartV2' || component === 'RadialChartV2')) {
    // Check if it's in {labels, series/datasets} object format and transform it
    const seriesOrDatasets = chartData.series || chartData.datasets;
    
    if (chartData.labels && seriesOrDatasets && Array.isArray(chartData.labels)) {
      console.log(`[ThesysRenderer] Transforming ${component} object data to array format`);
      
      // Handle both array of values (series) and array of objects with data (datasets)
      if (Array.isArray(seriesOrDatasets) && seriesOrDatasets.length > 0) {
        // Check if it's datasets format (array of objects with data property)
        if (typeof seriesOrDatasets[0] === 'object' && seriesOrDatasets[0].data) {
          // Gemini datasets format: [{data: [45,35,20], label: "..."}]
          const firstDataset = seriesOrDatasets[0];
          processedChartData = chartData.labels.map((label: string, i: number) => ({
            category: label,
            value: firstDataset.data?.[i] || 0
          }));
        } else {
          // Original series format: [45, 35, 20]
          processedChartData = chartData.labels.map((label: string, i: number) => ({
            category: label,
            value: seriesOrDatasets[i] || 0
          }));
        }
      }
    } else {
      console.warn(`[ThesysRenderer] ${component} expects array data but got:`, typeof chartData);
      return (
        <Card key={key} className="mb-8 border-dashed border-2 border-muted">
          <CardHeader>
            <CardTitle>{props.title || 'Chart'}</CardTitle>
          </CardHeader>
          <CardContent className="py-12 flex flex-col items-center justify-center text-center">
            <div className="text-6xl mb-4 opacity-50">📊</div>
            <h3 className="text-lg font-semibold text-muted-foreground mb-2">Invalid Chart Data Format</h3>
            <p className="text-sm text-muted-foreground max-w-md">The chart data format could not be processed.</p>
          </CardContent>
        </Card>
      );
    }
  }

  switch (component) {
    case 'BarChartV2':
      const isGrouped = props.variant === 'grouped';
      return (
        <Card key={key} className="mb-8 pdf-break-before pdf-no-break">
          {props.title && (
            <CardHeader>
              <CardTitle>{props.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent className="p-6 pt-6">
            <ResponsiveContainer width="100%" height={500}>
              <BarChart 
                data={transformV2Data(chartData)} 
                margin={{ top: 20, right: 30, left: 100, bottom: 80 }}
                barCategoryGap="30%"
                barGap={12}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                <XAxis 
                  dataKey="name" 
                  label={{ value: props.xAxisLabel, position: 'insideBottom', offset: -15, fill: 'hsl(var(--foreground))' }}
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <YAxis 
                  label={{ value: props.yAxisLabel, angle: -90, position: 'insideLeft', fill: 'hsl(var(--foreground))' }}
                  tick={{ fill: 'hsl(var(--muted-foreground))' }}
                />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))',
                    borderRadius: '0.5rem',
                    padding: '8px 12px'
                  }}
                  labelStyle={{ color: 'hsl(var(--popover-foreground))', fontWeight: 600 }}
                  itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))', paddingTop: '20px' }} />
                {getSeriesKeys(chartData).map((seriesKey: string, i: number) => (
                  <Bar
                    key={seriesKey}
                    dataKey={seriesKey}
                    name={seriesKey}
                    fill={CHART_COLORS[i % CHART_COLORS.length]}
                    stackId={isGrouped ? undefined : "stack"}
                    stroke="none"
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'RadarChartV2':
      return (
        <Card key={key} className="mb-8 pdf-break-before pdf-no-break">
          {props.title && (
            <CardHeader>
              <CardTitle>{props.title}</CardTitle>
            </CardHeader>
          )}
          <CardContent className="p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height={500}>
              <RadarChart data={transformV2Data(chartData)} margin={{ top: 60, right: 60, left: 60, bottom: 60 }}>
                <PolarGrid stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                <PolarAngleAxis dataKey="name" tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <PolarRadiusAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))',
                    borderRadius: '0.5rem',
                    padding: '8px 12px'
                  }}
                  labelStyle={{ color: 'hsl(var(--popover-foreground))', fontWeight: 600 }}
                  itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                {getSeriesKeys(chartData).map((seriesKey: string, i: number) => (
                  <Radar
                    key={seriesKey}
                    name={seriesKey}
                    dataKey={seriesKey}
                    stroke={CHART_COLORS[i % CHART_COLORS.length]}
                    fill={CHART_COLORS[i % CHART_COLORS.length]}
                    fillOpacity={0.6}
                  />
                ))}
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'PieChartV2':
      const pieData = processedChartData.map((item: any, i: number) => ({
        name: item.category || item.name,
        value: item.value,
        fill: CHART_COLORS[i % CHART_COLORS.length]
      }));
      
      // Calculate total for percentage
      const total = pieData.reduce((sum: number, item: any) => sum + item.value, 0);
      
      // Generate fallback title if missing
      const pieTitle = props.title || `Distribution: ${pieData.map((d: any) => d.name).join(' vs ')}`;
      
      return (
        <Card key={key} className="mb-8 pdf-break-before pdf-no-break">
          <CardHeader>
            <CardTitle>{pieTitle}</CardTitle>
            {props.description && (
              <CardDescription className="mt-2">{props.description}</CardDescription>
            )}
          </CardHeader>
          <CardContent className="p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height={500}>
              <PieChart margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
                <Pie
                  data={pieData}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={150}
                  label={{
                    fill: 'hsl(var(--foreground))',
                    fontSize: 14
                  }}
                >
                  {pieData.map((entry: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={entry.fill} />
                  ))}
                </Pie>
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))',
                    borderRadius: '0.5rem',
                    padding: '8px 12px'
                  }}
                  formatter={(value: any, name: string) => {
                    const percentage = ((value / total) * 100).toFixed(1);
                    return [`${value} (${percentage}%)`, name];
                  }}
                  labelStyle={{ color: 'hsl(var(--popover-foreground))', fontWeight: 600 }}
                  itemStyle={{ color: 'hsl(var(--popover-foreground))' }}
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
              </PieChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'RadialChartV2':
      // Beautiful gradient radial chart - unified classic colors
      const RADIAL_GRADIENT_COLORS = [
        '#4285f4',  // Blue
        '#34a853',  // Green
        '#ea8c00',  // Orange
        '#9aa0a6',  // Grey
        '#fbbc04',  // Yellow
        '#46bdc6',  // Teal
      ];
      
      const radialDataStyled = processedChartData.map((item: any, i: number) => {
        const colorIndex = Math.floor((i / processedChartData.length) * RADIAL_GRADIENT_COLORS.length);
        return {
          name: item.category || item.name,
          value: item.value,
          fill: RADIAL_GRADIENT_COLORS[Math.min(colorIndex, RADIAL_GRADIENT_COLORS.length - 1)]
        };
      });
      
      const barSize = radialDataStyled.length > 0 
        ? Math.max(18, Math.min(32, Math.floor(250 / radialDataStyled.length)))
        : 24;
      
      return (
        <Card key={key} className="mb-8 pdf-break-before pdf-no-break">
          {props.chartData?.header && (
            <CardHeader>
              {renderComponent(props.chartData.header, `${key}-header`)}
            </CardHeader>
          )}
          <CardContent className="p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height={550}>
              <RadialBarChart
                innerRadius="15%"
                outerRadius="85%"
                data={radialDataStyled}
                startAngle={135}
                endAngle={-135}
                barSize={barSize}
              >
                <RadialBar
                  dataKey="value"
                  cornerRadius={12}
                  background={{ 
                    fill: 'hsl(var(--muted))',
                    opacity: 0.3
                  }}
                  style={{
                    filter: 'drop-shadow(0 0 8px hsl(var(--primary) / 0.3))',
                  }}
                >
                  {radialDataStyled.map((entry: any, index: number) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.fill}
                      style={{
                        filter: `drop-shadow(0 0 6px ${entry.fill}40)`,
                      }}
                    />
                  ))}
                </RadialBar>
                <Legend 
                  iconSize={12}
                  layout="horizontal"
                  verticalAlign="bottom"
                  align="center"
                  wrapperStyle={{ 
                    paddingTop: '30px', 
                    color: 'hsl(var(--foreground))',
                    fontWeight: 500
                  }}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '0.5rem',
                    color: 'hsl(var(--popover-foreground))',
                    backdropFilter: 'blur(8px)',
                    boxShadow: '0 4px 16px rgba(0, 0, 0, 0.1)'
                  }}
                  formatter={(value: number) => (
                    typeof value === "number" 
                      ? [`${value.toFixed(0)}%`, ''] 
                      : value
                  )}
                />
              </RadialBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    default:
      return null;
  }
}

// ============================================================================
// Main Component Renderer
// ============================================================================

function renderComponent(comp: ThesysComponent | any, key: string | number): React.ReactNode {
  if (!comp) return null;
  
  // Normalize _type format to component format
  // The _type format uses { _type: "Card", title: "...", children: [...] }
  // The component format uses { component: "Card", props: { title: "...", children: [...] } }
  if (typeof comp === 'object' && '_type' in comp && !('component' in comp)) {
    const { _type, children, ...restProps } = comp;
    console.log(`[ThesysRenderer] Normalizing _type format: ${_type}`);
    comp = {
      component: _type,
      props: {
        ...restProps,
        children: children || []
      }
    };
  }
  
  // Log component being rendered
  if (comp.component) {
    console.log(`[ThesysRenderer] Rendering component: ${comp.component}`, comp.props ? 'with props' : 'no props');
  }
  
  // Handle demo_availability data objects in various formats
  if (typeof comp === 'object' && 'demo_availability' in comp) {
    // If it's JUST demo_availability data (no component property)
    if (!comp.component || comp.component === 'demo_availability') {
      return renderComponent(
        { 
          component: 'DemoAvailability', 
          props: { data: (comp as any).demo_availability } 
        },
        key
      );
    }
  }
  
  if (!comp.component) return null;
  
  const { component, props = {} } = comp;

  switch (component) {
    // ========================================================================
    // Layout Components
    // ========================================================================

    case 'Card':
      // Check if children includes a Header - if so, structure properly
      const cardChildren = props.children || [];
      const cardHeader = cardChildren.find((c: ThesysComponent) => 
        c.component === 'Header' || c.component === 'CardHeader'
      );
      const cardContent = cardChildren.filter((c: ThesysComponent) => 
        c.component !== 'Header' && c.component !== 'CardHeader'
      );
      
      // Premium card styling - modal-like appearance with generous spacing
      const premiumCardClass = "report-section overflow-hidden rounded-xl shadow-lg hover:shadow-xl transition-all duration-300 border border-border/50 bg-gradient-to-br from-card via-card to-muted/20 pdf-no-break";
      
      // Handle simple card with just title and/or content (Gemini _type format)
      if (cardChildren.length === 0 && (props.title || props.content || props.text)) {
        return (
          <Card key={key} className={premiumCardClass}>
            {props.title && (
              <CardHeader className="pb-4 bg-gradient-to-r from-primary/5 via-transparent to-transparent border-b border-border/30">
                <CardTitle className="text-xl font-bold text-foreground">{props.title}</CardTitle>
                {props.subtitle && (
                  <CardDescription className="mt-2 text-base text-muted-foreground">{props.subtitle}</CardDescription>
                )}
              </CardHeader>
            )}
            {(props.content || props.text) && (
              <CardContent className="p-6">
                <div className="prose prose-lg max-w-none dark:prose-invert prose-p:leading-relaxed prose-p:mb-4">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {formatMarkdownWithParagraphs(props.content || props.text)}
                  </ReactMarkdown>
                </div>
              </CardContent>
            )}
          </Card>
        );
      }
      
      return (
        <Card key={key} className={premiumCardClass}>
          {cardHeader && (
            <CardHeader className="pb-4 bg-gradient-to-r from-primary/5 via-transparent to-transparent border-b border-border/30">
              {cardHeader.props?.title && (
                <CardTitle className="text-xl font-bold text-foreground relative inline-block pb-2">
                  {cardHeader.props.title}
                  <span className="absolute bottom-0 left-0 h-1 w-20 bg-gradient-to-r from-primary to-transparent rounded-full"></span>
                </CardTitle>
              )}
              {cardHeader.props?.subtitle && (
                <CardDescription className="text-base mt-2 text-muted-foreground max-w-prose">
                  {cardHeader.props.subtitle}
                </CardDescription>
              )}
            </CardHeader>
          )}
          <CardContent className="p-6 space-y-6">
            {cardContent.map((child: ThesysComponent, i: number) => 
              renderComponent(child, `${key}-child-${i}`)
            )}
          </CardContent>
        </Card>
      );

    case 'CardHeader':
    case 'Header':
      // Check if this is a full report header (has version or logo)
      if (props.version || props.logo) {
        return (
          <div key={key} className="relative overflow-hidden rounded-lg bg-gradient-to-r from-primary/10 to-secondary/10 p-8 mb-8">
            {props.logo && <img src={props.logo} alt="Logo" className="h-8 mb-4 hidden" />}
            <div className="space-y-2">
              {props.title && <h1 className="text-3xl font-bold text-foreground">{props.title}</h1>}
              {props.subtitle && <p className="text-lg text-muted-foreground max-w-3xl">{props.subtitle}</p>}
              {props.version && <Badge variant="outline">Version {props.version}</Badge>}
            </div>
          </div>
        );
      }
      // When rendered standalone (outside Card), wrap in a card
      return (
        <Card key={key} className="overflow-hidden">
          <CardHeader className="bg-background/80 border-b border-border/40">
            {props.title && (
              <CardTitle className="text-2xl relative inline-block pb-2">
                {props.title}
                <span className="absolute bottom-0 left-0 h-0.5 w-32 bg-gradient-to-r from-warning to-transparent"></span>
              </CardTitle>
            )}
            {props.subtitle && (
              <CardDescription className="text-base mt-2 text-foreground/80 max-w-prose">
                {props.subtitle}
              </CardDescription>
            )}
          </CardHeader>
        </Card>
      );

    case 'MiniCardBlock':
      return (
        <section key={key} className="report-section">
          <SmartGrid columns={2} className="gap-4">
            {props.children?.map((child: ThesysComponent, i: number) => 
              renderComponent(child, `${key}-mini-${i}`)
            )}
          </SmartGrid>
        </section>
      );

    case 'MiniCard':
      const MiniIconComponent = props.icon?.name ? getIconComponent(props.icon.name) : null;
      
      // Handle lhs/rhs format (newer format with nested components)
      if (props.lhs || props.rhs) {
        return (
          <Card key={key} className="p-4 border-l-4 border-l-warning/50 shadow-md hover:shadow-lg transition-shadow">
            <div className="grid grid-cols-1 gap-4">
              {props.lhs && (
                <div className="space-y-2">
                  {renderComponent(props.lhs, `${key}-lhs`)}
                </div>
              )}
              {props.rhs && (
                <div className="space-y-2">
                  {renderComponent(props.rhs, `${key}-rhs`)}
                </div>
              )}
            </div>
          </Card>
        );
      }
      
      // Legacy format with direct props - Enhanced UI
      const { IconComponent: ContextIcon, colorClass } = getCardIconAndColor(props.title, props.text, props.value);
      const IconToUse = MiniIconComponent || ContextIcon;
      const bgClass = `bg-${colorClass}-500/10`;
      
      // Normalize currency display to GBP
      const displayValue = props.value ? convertToGBPCurrency(String(props.value)) : props.value;
      const displayText = props.text;
      
      return (
        <Card key={key} className="group p-5 border-l-4 border-l-warning/50 shadow-md hover:shadow-lg transition-all hover:scale-[1.02] bg-gradient-to-br from-card to-card/80">
          <div className="flex items-start gap-4">
            <div className={`p-3 rounded-xl ${bgClass} group-hover:scale-110 transition-transform`}>
              <IconToUse className={`h-6 w-6 text-${colorClass}-500`} />
            </div>
            <div className="flex-1 min-w-0">
              {props.title && <h4 className="font-semibold text-base mb-1.5 text-foreground">{props.title}</h4>}
              {displayText && <p className="text-sm text-muted-foreground leading-relaxed">{displayText}</p>}
              {displayValue && <p className="text-2xl font-bold mt-2.5 bg-gradient-to-r from-primary to-primary/70 bg-clip-text text-transparent">{displayValue}</p>}
            </div>
          </div>
        </Card>
      );

    case 'Section':
      // Handle Section component from _type format - generous spacing for breathing room
      return (
        <section key={key} className="report-section mb-12">
          {props.title && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-foreground relative inline-block pb-3">
                {props.title}
                <span className="absolute bottom-0 left-0 h-1 w-20 bg-gradient-to-r from-primary to-transparent rounded-full"></span>
              </h2>
            </div>
          )}
          <div className="space-y-8">
            {props.children?.map((child: any, i: number) => 
              renderComponent(child, `${key}-section-child-${i}`)
            )}
          </div>
        </section>
      );

    case 'SectionBlock':
      return (
        <div key={key} className="w-full space-y-8">
          {props.sections?.map((section: any, i: number) => (
            <section key={section.value || i} className="report-section">
              <div className="report-section__header">
                <h3>{section.trigger}</h3>
              </div>
              <div className="space-y-6">
                {section.content?.map((contentItem: ThesysComponent, j: number) =>
                  renderComponent(contentItem, `${key}-section-${i}-content-${j}`)
                )}
              </div>
            </section>
          ))}
        </div>
      );

    // ========================================================================
    // Content Components
    // ========================================================================

    case 'InlineHeader':
      return (
        <div key={key} className="space-y-2 mb-4">
          {props.heading && (
            <h3 className="text-xl font-semibold relative inline-block pb-2">
              {props.heading}
              <span className="absolute bottom-0 left-0 h-0.5 w-24 bg-gradient-to-r from-warning to-transparent"></span>
            </h3>
          )}
          {props.description && <p className="text-sm text-muted-foreground">{props.description}</p>}
        </div>
      );

    case 'Paragraph':
      // Enhanced paragraph component with markdown support and proper spacing
      const paragraphText = props.text || props.children || '';
      
      return (
        <div key={key} className="prose prose-lg dark:prose-invert max-w-none prose-p:leading-8 prose-p:mb-6 prose-strong:text-foreground">
          <ReactMarkdown remarkPlugins={[remarkGfm]}>
            {formatMarkdownWithParagraphs(paragraphText)}
          </ReactMarkdown>
        </div>
      );

    case 'SectionHeader':
      // Section header with title and optional subtitle
      return (
        <div key={key} className="mb-6 mt-8">
          <h3 className="text-xl font-semibold text-foreground mb-2">{props.title || props.text}</h3>
          {props.subtitle && <p className="text-muted-foreground">{props.subtitle}</p>}
        </div>
      );

    case 'TextContent':
      // Check if textMarkdown contains special JSON payloads
      const mdContent = props.textMarkdown || '';
      
      // Check for AdoptionCurves placeholder or JSON payload
      if (mdContent.includes('CHART_PLACEHOLDER') || mdContent.includes('AdoptionCurves payload') || (mdContent.includes('"analysis"') && mdContent.includes('"technology"'))) {
        try {
          let jsonStr = '';
          
          // First remove ANY chart placeholders (not just AdoptionCurves)
          let cleanedMarkdown = mdContent.replace(/\{\{CHART_PLACEHOLDER:[^}]+\}\}\s*/g, '');
          
          // First try to extract from markdown code fence
          const codeFenceMatch = cleanedMarkdown.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
          if (codeFenceMatch) {
            jsonStr = codeFenceMatch[1];
          } else if (cleanedMarkdown.trim().startsWith('{')) {
            // Try to parse the entire cleaned text as JSON (for raw JSON after placeholder removal)
            const trimmed = cleanedMarkdown.trim();
            const endIdx = trimmed.lastIndexOf('}');
            if (endIdx !== -1) {
              jsonStr = trimmed.substring(0, endIdx + 1);
            }
          } else {
            // Extract using balanced bracket matching for nested objects
            const startIdx = cleanedMarkdown.indexOf('{"analysis"');
            if (startIdx !== -1) {
              let depth = 0;
              let inString = false;
              let escapeNext = false;
              
              for (let i = startIdx; i < cleanedMarkdown.length; i++) {
                const char = cleanedMarkdown[i];
                
                if (escapeNext) {
                  escapeNext = false;
                  continue;
                }
                
                if (char === '\\') {
                  escapeNext = true;
                  continue;
                }
                
                if (char === '"' && !escapeNext) {
                  inString = !inString;
                  continue;
                }
                
                if (!inString) {
                  if (char === '{') depth++;
                  if (char === '}') {
                    depth--;
                    if (depth === 0) {
                      jsonStr = cleanedMarkdown.substring(startIdx, i + 1);
                      break;
                    }
                  }
                }
              }
            }
          }
          
          if (jsonStr) {
            const parsed = JSON.parse(jsonStr);
            if (parsed.analysis?.technology) {
              console.info('[ThesysRenderer] Client-side conversion of AdoptionCurves JSON to component');
              return renderComponent(
                {
                  component: 'AdoptionCurves',
                  props: parsed
                },
                `${key}-adoption-curves`
              );
            }
          }
        } catch (err) {
          console.error('[ThesysRenderer] Failed to parse AdoptionCurves JSON:', err);
          // Fall through to render as regular markdown
        }
      }
      
      // Check for demo_availability JSON - handle both standalone and "Demo & Trial Information" formats
      if (mdContent.includes('demo_availability') || mdContent.includes('Demo & Trial Information')) {
        try {
          // Extract JSON from markdown - handle various formats
          let jsonStr = mdContent;
          
          // Remove any heading text
          jsonStr = jsonStr.replace(/Demo & Trial Information\s*/i, '');
          
          // Try to extract from code block first
          const codeBlockMatch = jsonStr.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
          if (codeBlockMatch) {
            jsonStr = codeBlockMatch[1];
          } else {
            // Try to find raw JSON object using balanced bracket matching
            const startIdx = jsonStr.indexOf('{');
            if (startIdx !== -1) {
              let depth = 0;
              let inString = false;
              let escapeNext = false;
              
              for (let i = startIdx; i < jsonStr.length; i++) {
                const char = jsonStr[i];
                
                if (escapeNext) {
                  escapeNext = false;
                  continue;
                }
                
                if (char === '\\') {
                  escapeNext = true;
                  continue;
                }
                
                if (char === '"' && !escapeNext) {
                  inString = !inString;
                  continue;
                }
                
                if (!inString) {
                  if (char === '{') depth++;
                  if (char === '}') {
                    depth--;
                    if (depth === 0) {
                      jsonStr = jsonStr.substring(startIdx, i + 1);
                      break;
                    }
                  }
                }
              }
            }
          }
          
          const parsed = JSON.parse(jsonStr.trim());
          if (parsed.demo_availability && typeof parsed.demo_availability === 'object') {
            console.info('[ThesysRenderer] Client-side conversion of demo_availability JSON to component');
            return renderComponent(
              { 
                component: 'DemoAvailability', 
                props: { data: parsed.demo_availability } 
              },
              `${key}-demo-availability`
            );
          }
        } catch (err) {
          console.error('[ThesysRenderer] Failed to parse demo_availability JSON:', err);
          // Fall through to render as regular markdown
        }
      }
      
      // Check for <SocialSentimentCard> markdown format
      if (mdContent.includes('<SocialSentimentCard>') || mdContent.includes('Positive Sentiment')) {
        try {
          // Parse the markdown format into structured data
          const sentimentData: { positive: any[]; negative: any[]; neutral: any[] } = {
            positive: [],
            negative: [],
            neutral: []
          };
          
          // Extract content between <SocialSentimentCard> tags if present
          let contentToParse = mdContent;
          const tagMatch = mdContent.match(/<SocialSentimentCard>([\s\S]*?)<\/SocialSentimentCard>/);
          if (tagMatch) {
            contentToParse = tagMatch[1];
          }
          
          // Split by sentiment sections - handle both "### Positive Sentiment" and "Positive Sentiment" formats
          const sections = contentToParse.split(/(?:^|\n)(?:#{1,3}\s*)?(Positive|Negative|Neutral)\s+Sentiment\s*\n/i);
          
          for (let i = 1; i < sections.length; i += 2) {
            const sentimentType = sections[i]?.toLowerCase() as 'positive' | 'negative' | 'neutral';
            const content = sections[i + 1] || '';
            
            // Extract quotes - handle formats like:
            // "Quote text" - Source
            // "Quote text" — Source  
            // Also handle smart quotes
            const quoteMatches = content.matchAll(/[""]([^""]+)[""][\s]*[-–—]+[\s]*([^\n"]+)/g);
            
            for (const match of quoteMatches) {
              const quote = match[1]?.trim();
              const source = match[2]?.trim();
              
              if (quote && quote.length > 10) {
                sentimentData[sentimentType]?.push({
                  text: `"${quote}" - ${source}`,
                  quote,
                  source,
                  upvotes: 0
                });
              }
            }
          }
          
          const hasData = sentimentData.positive.length > 0 || sentimentData.negative.length > 0 || sentimentData.neutral.length > 0;
          
          if (hasData) {
            console.info('[ThesysRenderer] Parsed SocialSentimentCard markdown format, found:', {
              positive: sentimentData.positive.length,
              negative: sentimentData.negative.length,
              neutral: sentimentData.neutral.length
            });
            return renderComponent(
              { 
                component: 'SocialSentiment', 
                props: { data: sentimentData } 
              },
              `${key}-social-sentiment-md`
            );
          }
        } catch (err) {
          console.error('[ThesysRenderer] Failed to parse SocialSentimentCard markdown:', err);
        }
      }
      
      // Check for social_sentiment JSON (handle "Structured sentiment block" scenarios)
      if (mdContent.includes('social_sentiment') || mdContent.includes('Structured sentiment block')) {
        try {
          // Extract JSON from markdown - handle various formats
          let jsonStr = mdContent;
          
          // Remove any heading text like "Structured sentiment block"
          jsonStr = jsonStr.replace(/Structured sentiment block\s*/i, '');
          
          // Try to extract from code block first
          const codeBlockMatch = jsonStr.match(/```(?:json)?\s*(\{[\s\S]*?\})\s*```/);
          if (codeBlockMatch) {
            jsonStr = codeBlockMatch[1];
          } else {
            // Try to find raw JSON object
            const startIdx = jsonStr.indexOf('{');
            if (startIdx !== -1) {
              // Use balanced bracket matching
              let depth = 0;
              let inString = false;
              let escapeNext = false;
              
              for (let i = startIdx; i < jsonStr.length; i++) {
                const char = jsonStr[i];
                
                if (escapeNext) {
                  escapeNext = false;
                  continue;
                }
                
                if (char === '\\') {
                  escapeNext = true;
                  continue;
                }
                
                if (char === '"' && !escapeNext) {
                  inString = !inString;
                  continue;
                }
                
                if (!inString) {
                  if (char === '{') depth++;
                  if (char === '}') {
                    depth--;
                    if (depth === 0) {
                      jsonStr = jsonStr.substring(startIdx, i + 1);
                      break;
                    }
                  }
                }
              }
            }
          }
          
          const parsed = JSON.parse(jsonStr.trim());
          if (parsed.social_sentiment && typeof parsed.social_sentiment === 'object') {
            console.info('[ThesysRenderer] Client-side conversion of social_sentiment JSON to component');
            return renderComponent(
              { 
                component: 'SocialSentiment', 
                props: { data: parsed.social_sentiment } 
              },
              `${key}-social-sentiment`
            );
          }
        } catch (err) {
          console.error('[ThesysRenderer] Failed to parse social_sentiment JSON:', err);
          // Fall through to render as regular markdown
        }
      }
      
      // Check if this is an executive summary
      if (mdContent.toUpperCase().includes('EXECUTIVE SUMMARY')) {
        console.log('[ThesysRenderer] Executive Summary markdown:', mdContent);
        
        // Split by the heading to get content after it
        const parts = mdContent.split(/#+\s*executive\s+summary/i);
        const contentAfterHeading = parts.length > 1 ? parts[1].trim() : mdContent;
        
        console.log('[ThesysRenderer] Content after heading:', contentAfterHeading);
        
        // Parse lines
        const lines = contentAfterHeading.split('\n').map((l: string) => l.trim()).filter(Boolean);
        const listItems: string[] = [];
        const introLines: string[] = [];
        
        lines.forEach((line: string) => {
          // Check if it's a list item (starts with -, *, •, or number.)
          if (line.match(/^[-*•]\s+/) || line.match(/^\d+\.\s+/)) {
            const cleanItem = line.replace(/^[-*•]\s+/, '').replace(/^\d+\.\s+/, '');
            if (cleanItem) listItems.push(cleanItem);
          } else if (line) {
            // It's regular text
            introLines.push(line);
          }
        });
        
        const introText = introLines.join(' ');
        
        console.log('[ThesysRenderer] Parsed intro:', introText);
        console.log('[ThesysRenderer] Parsed list items:', listItems);
        
        return (
          <article key={key} className="executive-summary mt-8">
            <div className="flex mb-8">
              <div className="inline-block rounded-full p-[1px]" style={{ background: 'linear-gradient(135deg, hsl(45 100% 50%), hsl(25 100% 50%))' }}>
                <div className="rounded-full bg-background px-3 py-1">
                  <h2 className="text-xs font-medium text-foreground m-0 uppercase tracking-wide">Executive Summary</h2>
                </div>
              </div>
            </div>
            {introText && (
              <p className="executive-summary__intro">{introText}</p>
            )}
            {listItems.length > 0 && (
              <ul className="executive-summary__list">
                {listItems.map((item, i) => (
                  <li key={i}>{item}</li>
                ))}
              </ul>
            )}
          </article>
        );
      }
      
      return (
        <article key={key} className="report-section report-prose">
          <div className="prose prose-lg max-w-none dark:prose-invert prose-p:leading-8 prose-p:mb-6">
            <TruncatedMarkdown markdown={mdContent} />
          </div>
        </article>
      );

    case 'Markdown':
    case 'MarkdownV2':
      // Handle Markdown component from _type format (Gemini) and V2 format
      const markdownText = props.content || props.text || props.children || props.textMarkdown || '';
      
      // Check if this is a numbered section heading (e.g., "## 1. Core Architecture")
      const numberedSectionMatch = markdownText.match(/^##\s*(\d+)\.\s+(.+?)(?:\n|$)/);
      const isNumberedSection = numberedSectionMatch !== null;
      const sectionNum = numberedSectionMatch ? parseInt(numberedSectionMatch[1]) : 0;
      const sectionTitle = numberedSectionMatch ? numberedSectionMatch[2].trim() : '';
      const remainingMarkdown = isNumberedSection ? markdownText.replace(/^##\s*\d+\.\s+.+?\n+/, '').trim() : markdownText;
      
      // Color variants for numbered sections
      const sectionColors = [
        { text: 'text-violet-600 dark:text-violet-400', border: 'border-violet-500', bg: 'bg-violet-500' },
        { text: 'text-blue-600 dark:text-blue-400', border: 'border-blue-500', bg: 'bg-blue-500' },
        { text: 'text-emerald-600 dark:text-emerald-400', border: 'border-emerald-500', bg: 'bg-emerald-500' },
        { text: 'text-amber-600 dark:text-amber-400', border: 'border-amber-500', bg: 'bg-amber-500' },
        { text: 'text-rose-600 dark:text-rose-400', border: 'border-rose-500', bg: 'bg-rose-500' },
        { text: 'text-indigo-600 dark:text-indigo-400', border: 'border-indigo-500', bg: 'bg-indigo-500' },
        { text: 'text-teal-600 dark:text-teal-400', border: 'border-teal-500', bg: 'bg-teal-500' },
        { text: 'text-fuchsia-600 dark:text-fuchsia-400', border: 'border-fuchsia-500', bg: 'bg-fuchsia-500' },
        { text: 'text-sky-600 dark:text-sky-400', border: 'border-sky-500', bg: 'bg-sky-500' },
      ];
      const colorVariant = sectionColors[(sectionNum - 1) % sectionColors.length] || sectionColors[0];
      
      // Special styling for numbered sections
      if (isNumberedSection) {
        return (
          <article key={key} className="report-section">
            <Card className={`border-l-4 ${colorVariant.border} shadow-md overflow-hidden`}>
              <CardHeader className="pb-4">
                <div className="flex items-center gap-4">
                  <div className={`w-10 h-10 rounded-lg ${colorVariant.bg} flex items-center justify-center shadow-sm flex-shrink-0`}>
                    <span className="text-white font-bold text-lg">{sectionNum}</span>
                  </div>
                  <h2 className={`text-2xl font-bold tracking-tight ${colorVariant.text}`}>
                    {sectionTitle}
                  </h2>
                </div>
              </CardHeader>
              {remainingMarkdown && (
                <CardContent className="pt-0">
                  <div className="prose prose-lg max-w-none dark:prose-invert prose-p:leading-8 prose-p:mb-4 prose-headings:text-foreground prose-headings:font-bold prose-strong:text-foreground prose-h3:text-xl prose-h3:font-semibold">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {formatMarkdownWithParagraphs(remainingMarkdown)}
                    </ReactMarkdown>
                  </div>
                </CardContent>
              )}
            </Card>
          </article>
        );
      }
      
      // Check if this is a conclusion/recommendation section for special styling
      const isConclusion = markdownText.toLowerCase().includes('conclusion') || 
                          markdownText.toLowerCase().includes('recommendation') ||
                          markdownText.toLowerCase().includes('final verdict');
      
      // Check for executive summary
      const isExecutiveSummary = markdownText.toLowerCase().includes('executive summary');
      
      // Special styling for conclusions - make them stand out
      if (isConclusion && markdownText.includes('###')) {
        return (
          <article key={key} className="report-section">
            <Card className="border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-transparent shadow-lg">
              <CardContent className="pt-6">
                <div className="flex items-start gap-4">
                  <div className="p-3 rounded-xl bg-primary/10 flex-shrink-0">
                    <Icons.Award className="h-6 w-6 text-primary" />
                  </div>
                  <div className="prose prose-lg max-w-none dark:prose-invert prose-p:leading-8 prose-p:mb-4 prose-headings:text-foreground prose-headings:font-bold prose-strong:text-foreground prose-h2:text-2xl prose-h3:text-xl prose-h3:font-bold">
                    <ReactMarkdown remarkPlugins={[remarkGfm]}>
                      {formatMarkdownWithParagraphs(markdownText)}
                    </ReactMarkdown>
                  </div>
                </div>
              </CardContent>
            </Card>
          </article>
        );
      }
      
      // Special styling for executive summary - prominent header
      if (isExecutiveSummary) {
        return (
          <article key={key} className="report-section">
            <Card className="border-l-4 border-l-primary shadow-md">
              <CardContent className="pt-6">
                <div className="prose prose-lg max-w-none dark:prose-invert prose-p:leading-8 prose-p:mb-4 prose-headings:text-foreground prose-headings:font-bold prose-strong:text-foreground prose-h2:text-2xl prose-h2:mb-4 prose-h2:pb-2 prose-h2:border-b prose-h2:border-border">
                  <ReactMarkdown remarkPlugins={[remarkGfm]}>
                    {formatMarkdownWithParagraphs(markdownText)}
                  </ReactMarkdown>
                </div>
              </CardContent>
            </Card>
          </article>
        );
      }
      
      return (
        <article key={key} className="report-section report-prose">
          <div className="prose prose-lg max-w-none dark:prose-invert prose-p:leading-8 prose-p:mb-6 prose-headings:text-foreground prose-headings:font-bold prose-strong:text-foreground prose-h2:text-2xl prose-h3:text-xl prose-h3:font-semibold">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {formatMarkdownWithParagraphs(markdownText)}
            </ReactMarkdown>
          </div>
        </article>
      );

    case 'LayoutV2':
      // Handle LayoutV2 container - render children with grid layout
      const layoutChildren = props.children || [];
      const layoutConfig = props.layout || '1';
      
      // Parse layout like "1,1" or "1,2" or "1"
      const columns = layoutConfig.split(',').length;
      const gridClass = columns === 1 ? 'grid-cols-1' : columns === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1 md:grid-cols-3';
      
      return (
        <div key={key} className={`grid ${gridClass} gap-6`}>
          {layoutChildren.map((child: any, i: number) => renderComponent(child, `${key}-layout-child-${i}`))}
        </div>
      );

    case 'DataTile':
      const TileIconComponent = props.child?.props?.name ? getIconComponent(props.child.props.name) : null;
      return (
        <div key={key} className="space-y-2">
          <div className="flex items-center gap-2">
          {TileIconComponent && (
              <div className="p-1.5 rounded-lg bg-warning/10">
                <TileIconComponent className="h-4 w-4 text-warning" />
              </div>
            )}
            <span className="text-3xl font-bold">{props.amount}</span>
          </div>
          {props.description && (
            <p className="text-sm text-muted-foreground">{props.description}</p>
          )}
        </div>
      );

    case 'Stats':
      return (
        <div key={key} className="space-y-1">
          <p className="text-xs text-muted-foreground uppercase tracking-wide">{props.label}</p>
          <p className="text-2xl font-semibold">{props.number}</p>
        </div>
      );

    case 'ProfileTile':
      const ProfileIconComponent = props.child?.props?.name ? getIconComponent(props.child.props.name) : null;
      return (
        <div key={key} className="flex items-center gap-3">
          {ProfileIconComponent && (
            <div className="p-2 rounded-lg bg-warning/10">
              <ProfileIconComponent className="h-6 w-6 text-warning" />
            </div>
          )}
          <div>
            <h4 className="font-semibold">{props.title}</h4>
            {props.label && <p className="text-sm text-muted-foreground">{props.label}</p>}
          </div>
        </div>
      );

    case 'Icon':
      const IconComp = props.name ? getIconComponent(props.name) : null;
      if (!IconComp) return null;
      return <IconComp key={key} className={props.className || "h-4 w-4"} />;

    case 'TagBlock':
      return (
        <div key={key} className="flex flex-wrap gap-2">
          {props.children?.map((tag: any, i: number) => {
            const TagIcon = tag.iconName ? getIconComponent(tag.iconName) : null;
            return (
              <Badge key={i} variant="secondary" className="gap-1.5">
                {TagIcon && <TagIcon className="h-3 w-3" />}
                {tag.text}
              </Badge>
            );
          })}
        </div>
      );

    case 'List':
      return (
        <div key={key} className="space-y-3">
          {props.items?.map((item: any, i: number) => {
            // Handle string items (OpenAI format) - parse **bold:** format
            if (typeof item === 'string') {
              const boldMatch = item.match(/^\*\*(.+?)\*\*:?\s*(.*)/s);
              const title = boldMatch ? boldMatch[1] : item;
              const description = boldMatch ? boldMatch[2] : '';
              
              return (
                <div key={i} className="flex gap-3 p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                  <CheckCircle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
                  <div className="flex-1">
                    <h4 className="font-semibold">{title}</h4>
                    {description && <p className="text-sm text-muted-foreground mt-1">{description}</p>}
                  </div>
                </div>
              );
            }
            
            // Handle object items (original format)
            const ListIconComponent = item.iconName ? getIconComponent(item.iconName) : null;
            return (
              <div key={i} className="flex gap-3 p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                {ListIconComponent ? (
                  <ListIconComponent className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
                ) : (
                  <CheckCircle className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />
                )}
                <div className="flex-1">
                  <h4 className="font-semibold">{item.title}</h4>
                  {item.subtitle && <p className="text-sm text-muted-foreground mt-1">{item.subtitle}</p>}
                </div>
              </div>
            );
          })}
        </div>
      );

    // ========================================================================
    // Interactive Components
    // ========================================================================

    case 'Tabs':
      return (
        <Tabs key={key} defaultValue={props.children?.[0]?.value} className="w-full">
          <TabsList className="grid w-full grid-cols-3 gap-2 bg-muted/50 p-2">
            {props.children?.map((tab: any) => {
              const IconComponent = tab.trigger?.icon?.props?.name ? getIconComponent(tab.trigger.icon.props.name) : null;
              return (
                <TabsTrigger key={tab.value} value={tab.value} className="flex items-center gap-2">
                  {IconComponent && <IconComponent className="h-4 w-4" />}
                  {tab.trigger?.text}
                </TabsTrigger>
              );
            })}
          </TabsList>
          {props.children?.map((tab: any) => (
            <TabsContent key={tab.value} value={tab.value} className="mt-6 space-y-4">
              {tab.content?.map((content: ThesysComponent, i: number) => 
                renderComponent(content, `${key}-tab-${tab.value}-${i}`)
              )}
            </TabsContent>
          ))}
        </Tabs>
      );

    case 'Accordion':
      return (
        <div key={key} className="w-full space-y-4 mb-6 pdf-no-break">
          {props.children?.map((item: any, i: number) => (
            <div key={item.value || i} className="border rounded-lg bg-card overflow-hidden pdf-no-break">
              <div className="bg-muted/50 px-6 py-4 border-b">
                <div className="flex items-center gap-3">
                  {item.trigger?.icon?.props?.name && (() => {
                    const IconComponent = getIconComponent(item.trigger.icon.props.name);
                    return IconComponent ? <IconComponent className="h-5 w-5 text-warning flex-shrink-0" /> : null;
                  })()}
                  <span className="font-semibold text-foreground">{item.trigger?.text}</span>
                </div>
              </div>
              <div className="px-6 py-6">
                <div className="space-y-4">
                  {item.content?.map((content: ThesysComponent, j: number) => 
                    renderComponent(content, `${key}-accordion-${i}-${j}`)
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      );

    // ========================================================================
    // Alert Components
    // ========================================================================

    case 'Callout':
    case 'CalloutV2':
      const variant = props.variant === 'info' ? 'default' : 'destructive';
      return (
        <Alert key={key} variant={variant} className="border-2">
          <AlertTitle className="text-lg font-semibold">{props.title}</AlertTitle>
          <AlertDescription className="mt-2">{props.description}</AlertDescription>
        </Alert>
      );

    // ========================================================================
    // Chart Components - V1 (simple data format)
    // ========================================================================

    case 'BarChart':
      const barData = props.data && props.data.length > 0 ? props.data : EXAMPLE_BAR_DATA;
      return (
        <Card key={key} className="report-section pdf-break-before pdf-no-break">
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
            {!props.data && <CardDescription className="text-xs text-muted-foreground">Example data shown</CardDescription>}
          </CardHeader>
          <CardContent className="h-[450px] p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={barData} 
                margin={{ top: 20, right: 20, left: 20, bottom: 60 }}
                barCategoryGap="30%"
                barGap={12}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                <XAxis dataKey={props.xKey || "name"} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))'
                  }} 
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                <Bar dataKey={props.yKey || "value"} fill="hsl(var(--primary))" stroke="none" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'LineChart':
      const lineData = props.data && props.data.length > 0 ? props.data : EXAMPLE_LINE_DATA;
      return (
        <Card key={key} className="report-section pdf-break-before pdf-no-break">
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
            {!props.data && <CardDescription className="text-xs text-muted-foreground">Example data shown</CardDescription>}
          </CardHeader>
          <CardContent className="h-[450px] p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={lineData} margin={{ top: 20, right: 20, left: 20, bottom: 60 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                <XAxis dataKey={props.xKey || "name"} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <YAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))'
                  }} 
                />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                <Line type="monotone" dataKey={props.yKey || "value"} stroke="hsl(var(--primary))" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'PieChart':
      const pieChartData = props.data && props.data.length > 0 ? props.data : EXAMPLE_PIE_DATA;
      const PIE_CHART_COLORS = ['hsl(var(--primary))', 'hsl(var(--secondary))', 'hsl(var(--accent))', 'hsl(var(--muted))'];
      
      // Generate fallback title if missing
      const v1PieTitle = props.title || `Distribution: ${pieChartData.map((d: any) => d[props.nameKey || 'name']).join(' vs ')}`;
      
      return (
        <Card key={key} className="report-section pdf-break-before pdf-no-break">
          <CardHeader>
            <CardTitle>{v1PieTitle}</CardTitle>
            {props.description && (
              <CardDescription className="mt-2">{props.description}</CardDescription>
            )}
            {!props.data && <CardDescription className="text-xs text-muted-foreground">Example data shown</CardDescription>}
          </CardHeader>
          <CardContent className="h-[450px] p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart margin={{ top: 20, right: 20, left: 20, bottom: 20 }}>
                <Pie
                  data={pieChartData}
                  dataKey={props.valueKey || "value"}
                  nameKey={props.nameKey || "name"}
                  cx="50%"
                  cy="50%"
                  outerRadius={120}
                  label={{
                    fill: 'hsl(var(--foreground))',
                    fontSize: 14
                  }}
                >
                  {pieChartData?.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={PIE_CHART_COLORS[index % PIE_CHART_COLORS.length]} stroke="none" />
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
      );

    case 'RadarChart':
      const radarData = props.data && props.data.length > 0 ? props.data : EXAMPLE_RADAR_DATA;
      return (
        <Card key={key} className="report-section pdf-break-before pdf-no-break">
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
            {!props.data && <CardDescription className="text-xs text-muted-foreground">Example data shown</CardDescription>}
          </CardHeader>
          <CardContent className="h-[450px] p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} margin={{ top: 40, right: 40, left: 40, bottom: 40 }}>
                <PolarGrid stroke="hsl(var(--muted-foreground))" opacity={0.3} />
                <PolarAngleAxis dataKey={props.angleKey || "subject"} tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <PolarRadiusAxis tick={{ fill: 'hsl(var(--muted-foreground))' }} />
                <Tooltip 
                  contentStyle={{ 
                    backgroundColor: 'hsl(var(--popover))', 
                    border: '1px solid hsl(var(--border))',
                    color: 'hsl(var(--popover-foreground))'
                  }} 
                />
                <Radar
                  name={props.radarName || "A"}
                  dataKey="A"
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.6}
                />
                {radarData === EXAMPLE_RADAR_DATA && (
                  <Radar
                    name="B"
                    dataKey="B"
                    stroke="hsl(var(--secondary))"
                    fill="hsl(var(--secondary))"
                    fillOpacity={0.6}
                  />
                )}
              </RadarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'AreaChart':
      const areaData = props.data && props.data.length > 0 ? props.data : EXAMPLE_LINE_DATA;
      return (
        <Card key={key} className="report-section pdf-break-before pdf-no-break">
          <CardHeader>
            {props.title && <CardTitle>{props.title}</CardTitle>}
            {!props.data && <CardDescription className="text-xs text-muted-foreground">Example data shown</CardDescription>}
          </CardHeader>
          <CardContent className="h-[400px] p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={areaData}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey={props.xKey || "name"} tick={{ fill: 'hsl(var(--foreground))' }} />
                <YAxis tick={{ fill: 'hsl(var(--foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))' }} />
                <Legend wrapperStyle={{ color: 'hsl(var(--foreground))' }} />
                <Area
                  type="monotone"
                  dataKey={props.yKey || "value"}
                  stroke="hsl(var(--primary))"
                  fill="hsl(var(--primary))"
                  fillOpacity={0.6}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'SingleStackedBarChart':
      return (
        <Card key={key} className="report-section">
          <CardContent className="h-[300px] p-chart pt-chart-top">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart 
                data={props.chartData?.data} 
                layout="horizontal"
                barCategoryGap="30%"
                barGap={12}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis type="number" tick={{ fill: 'hsl(var(--foreground))' }} />
                <YAxis dataKey="category" type="category" tick={{ fill: 'hsl(var(--foreground))' }} />
                <Tooltip contentStyle={{ backgroundColor: 'hsl(var(--popover))', border: '1px solid hsl(var(--border))' }} />
                <Bar dataKey="value" fill="hsl(var(--primary))" stroke="none" />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    // ========================================================================
    // Data Evidence Components
    // ========================================================================
    
    case 'SupportingEvidence':
      return <SupportingEvidenceCard key={key} evidence={props.evidence || props.data} title={props.title} description={props.description} />;
    
    case 'SocialSentiment':
    case 'SocialSentimentCard':
      // Handle both props.data and props.social_sentiment formats
      const sentimentData = props.data || props.social_sentiment || props.sentiment_data;
      return <SocialSentimentCard key={key} data={sentimentData} title={props.title} description={props.description} />;
    
    case 'CostBreakdown':
    case 'CostBreakdownCard':
      return <CostBreakdownCard key={key} items={props.items || []} total={props.total} currency={props.currency || '£'} />;
    
    case 'CommunityActivity':
      return <CommunityActivityCard key={key} data={props.data} title={props.title} description={props.description} />;
    
    case 'AnalystOpinion':
    case 'AnalystOpinionBlock':
      // Analyst quotes are banned per LANGUAGE_RULES.bannedFirms - return null
      return null;
    
    // Innovation Models (Perplexity-powered charts with UK English explanations)
    case 'TechFitMap':
      // Handle multiple data formats:
      // 1. Standard: { data: [{ vendor, x, y }] }
      // 2. Gemini _type format: { points: [{ name, x, y }], xAxis, yAxis }
      // 3. Comparison format: { items: [{ name, vendor1, vendor2, description }] }
      let techFitData = props.data || props.points;
      const techFitXLabel = props.xLabel || props.xAxis?.label || 'Customer proof';
      const techFitYLabel = props.yLabel || props.yAxis?.label || 'Execution';
      
      // Handle comparison format (items with vendor scores)
      if (!techFitData && props.items && Array.isArray(props.items)) {
        // Transform comparison format to chart-compatible format
        // Each item becomes a comparison point
        return (
          <Card key={key} className="rounded-xl shadow-lg overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent border-b">
              <CardTitle className="flex items-center gap-2">
                <Icons.Grid3x3 className="h-5 w-5 text-primary" />
                {props.title || 'Technology Fitment Analysis'}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                {props.items.map((item: any, index: number) => {
                  // Get the two vendor scores (dynamically detect vendor keys)
                  const vendorKeys = Object.keys(item).filter(k => 
                    k !== 'name' && k !== 'description' && typeof item[k] === 'number'
                  );
                  const vendor1Key = vendorKeys[0] || 'vendor1';
                  const vendor2Key = vendorKeys[1] || 'vendor2';
                  const score1 = item[vendor1Key] || 0;
                  const score2 = item[vendor2Key] || 0;
                  
                  return (
                    <div key={index} className="p-4 rounded-lg bg-muted/50 space-y-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-semibold text-foreground">{item.name}</h4>
                        <div className="flex gap-4 text-sm">
                          <span className="text-blue-600 font-medium">{vendor1Key}: {score1}%</span>
                          <span className="text-orange-500 font-medium">{vendor2Key}: {score2}%</span>
                        </div>
                      </div>
                      <div className="flex gap-2 h-3">
                        <div 
                          className="bg-blue-500 rounded-full transition-all" 
                          style={{ width: `${score1}%` }}
                        />
                      </div>
                      <div className="flex gap-2 h-3">
                        <div 
                          className="bg-orange-400 rounded-full transition-all" 
                          style={{ width: `${score2}%` }}
                        />
                      </div>
                      {item.description && (
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      }
      
      // Normalize data - Gemini format uses name, standard uses vendor
      // Also scale if values are 0-10 (Gemini) vs 0-100 (standard)
      const normalizedTechFitData = techFitData?.map((point: any) => {
        const x = point.x ?? point.customer_proof ?? 0;
        const y = point.y ?? point.execution_strength ?? 0;
        // Scale up if values appear to be 0-10
        const scaledX = x <= 10 ? x * 10 : x;
        const scaledY = y <= 10 ? y * 10 : y;
        return {
          vendor: point.vendor || point.name || 'Unknown',
          x: scaledX,
          y: scaledY,
        };
      });
      
      if (!normalizedTechFitData || normalizedTechFitData.length === 0) {
        return (
          <Card key={key} className="rounded-xl shadow-lg overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent border-b">
              <CardTitle>{props.title || 'Technology Fit Analysis'}</CardTitle>
              {props.description && <CardDescription>{props.description}</CardDescription>}
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Icons.Grid3x3 className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">TechFit Map data is being generated.</p>
              </div>
            </CardContent>
          </Card>
        );
      }
      return (
        <div key={key} className="w-full">
          <TechFitMapWithExplanation 
            data={normalizedTechFitData} 
            xLabel={techFitXLabel} 
            yLabel={techFitYLabel} 
            title={props.title} 
            showExplanation={props.showExplanation !== false} 
          />
        </div>
      );
    
    case 'SignalCurve':
      if (!props.data || (Array.isArray(props.data) && props.data.length === 0)) {
        return (
          <Card key={key}>
            <CardHeader>
              <CardTitle>{props.title || 'Signal Curve Analysis'}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Icons.Activity className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">Signal Curve data is being generated.</p>
              </div>
            </CardContent>
          </Card>
        );
      }
      return <SignalCurveWithExplanation key={key} data={props.data} theme={props.theme} showExplanation={props.showExplanation !== false} />;
    
    case 'ValueMap':
      // Handle multiple data formats:
      // 1. Standard: { data: [{ name, x, y }] }
      // 2. Gemini _type format: { points: [{ name, x, y }], xAxis, yAxis }
      // 3. Comparison format: { items: [{ name, vendor1, vendor2, description }] }
      let valueMapData = props.data || props.points;
      const valueMapXLabel = props.xLabel || props.xAxis?.label || 'Value';
      const valueMapYLabel = props.yLabel || props.yAxis?.label || 'Impact';
      
      // Handle comparison format (items with vendor scores)
      if (!valueMapData && props.items && Array.isArray(props.items)) {
        return (
          <Card key={key} className="rounded-xl shadow-lg overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent border-b">
              <CardTitle className="flex items-center gap-2">
                <Icons.Target className="h-5 w-5 text-primary" />
                {props.title || 'Business Value Proposition'}
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-6">
              <div className="space-y-4">
                {props.items.map((item: any, index: number) => {
                  // Get the two vendor scores (dynamically detect vendor keys)
                  const vendorKeys = Object.keys(item).filter(k => 
                    k !== 'name' && k !== 'description' && typeof item[k] === 'number'
                  );
                  const vendor1Key = vendorKeys[0] || 'vendor1';
                  const vendor2Key = vendorKeys[1] || 'vendor2';
                  const score1 = item[vendor1Key] || 0;
                  const score2 = item[vendor2Key] || 0;
                  
                  return (
                    <div key={index} className="p-4 rounded-lg bg-muted/50 space-y-3">
                      <div className="flex justify-between items-center">
                        <h4 className="font-semibold text-foreground">{item.name}</h4>
                        <div className="flex gap-4 text-sm">
                          <span className="text-blue-600 font-medium">{vendor1Key}: {score1}%</span>
                          <span className="text-orange-500 font-medium">{vendor2Key}: {score2}%</span>
                        </div>
                      </div>
                      <div className="flex gap-2 h-3">
                        <div 
                          className="bg-blue-500 rounded-full transition-all" 
                          style={{ width: `${score1}%` }}
                        />
                      </div>
                      <div className="flex gap-2 h-3">
                        <div 
                          className="bg-orange-400 rounded-full transition-all" 
                          style={{ width: `${score2}%` }}
                        />
                      </div>
                      {item.description && (
                        <p className="text-sm text-muted-foreground">{item.description}</p>
                      )}
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>
        );
      }
      
      // Normalize data - scale if values are 0-10
      const normalizedValueMapData = valueMapData?.map((point: any) => {
        const x = point.x ?? 0;
        const y = point.y ?? 0;
        const scaledX = x <= 10 ? x * 10 : x;
        const scaledY = y <= 10 ? y * 10 : y;
        return {
          name: point.name || point.vendor || 'Unknown',
          x: scaledX,
          y: scaledY,
          value: point.value,
        };
      });
      
      if (!normalizedValueMapData || normalizedValueMapData.length === 0) {
        return (
          <Card key={key} className="rounded-xl shadow-lg overflow-hidden">
            <CardHeader className="bg-gradient-to-r from-primary/5 to-transparent border-b">
              <CardTitle>{props.title || 'Value Map'}</CardTitle>
              {props.description && <CardDescription>{props.description}</CardDescription>}
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Icons.Target className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">Value Map data is being generated.</p>
              </div>
            </CardContent>
          </Card>
        );
      }
      return (
        <div key={key} className="w-full">
          <ValueMapWithExplanation 
            data={normalizedValueMapData} 
            title={props.title}
            xLabel={valueMapXLabel}
            yLabel={valueMapYLabel}
            showExplanation={props.showExplanation !== false} 
          />
        </div>
      );
    
    case 'CapabilityLadder':
      // Handle missing data gracefully
      if (!props.data || (Array.isArray(props.data) && props.data.length === 0)) {
        return (
          <Card key={key}>
            <CardHeader>
              <CardTitle>{props.title || 'Capability Maturity Assessment'}</CardTitle>
              {props.description && <CardDescription>{props.description}</CardDescription>}
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Icons.TrendingUp className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">
                  Capability assessment data is being generated. Check back shortly.
                </p>
              </div>
            </CardContent>
          </Card>
        );
      }
      return <CapabilityLadderWithExplanation key={key} data={props.data} title={props.title} showExplanation={props.showExplanation !== false} />;
    
    case 'FeaturePriorityGrid':
    case 'FeaturePriority':
      if (!props.data || (Array.isArray(props.data) && props.data.length === 0)) {
        return (
          <Card key={key}>
            <CardHeader>
              <CardTitle>{props.title || 'Feature Priority Grid'}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Icons.Grid3x3 className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">Feature Priority data is being generated.</p>
              </div>
            </CardContent>
          </Card>
        );
      }
      return <FeaturePriorityGridWithExplanation key={key} data={props.data} showExplanation={props.showExplanation !== false} />;
    
    case 'SignalHorizon':
      if (!props.data || (Array.isArray(props.data) && props.data.length === 0)) {
        return (
          <Card key={key}>
            <CardHeader>
              <CardTitle>{props.title || 'Signal Horizon'}</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Icons.Telescope className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">Signal Horizon data is being generated.</p>
              </div>
            </CardContent>
          </Card>
        );
      }
      return <SignalHorizonWithExplanation key={key} data={props.data} showExplanation={props.showExplanation !== false} />;
    
    case 'ComparisonGrid':
      return (
        <ComparisonGrid 
          key={key} 
          title={props.title}
          entities={props.entities || []}
          features={props.features || []}
          highlightBest={props.highlightBest}
        />
      );

    case 'LearningResourceBlock':
      // Parse children to extract InlineHeader, TextContent, and Button components
      const resourceCards = [];
      let currentCard: any = { heading: '', description: '', button: null };
      
      props.children?.forEach((child: ThesysComponent, idx: number) => {
        if (child.component === 'InlineHeader') {
          // If we have accumulated data, push it
          if (currentCard.heading || currentCard.description) {
            resourceCards.push({ ...currentCard });
          }
          // Start new card
          currentCard = { 
            heading: child.props?.heading || '', 
            description: child.props?.description || '',
            button: null 
          };
        } else if (child.component === 'TextContent') {
          currentCard.description = child.props?.textMarkdown || '';
        } else if (child.component === 'Button') {
          currentCard.button = child;
        }
      });
      
      // Push the last card
      if (currentCard.heading || currentCard.description) {
        resourceCards.push(currentCard);
      }
      
      return (
        <section key={key} className="report-section">
          <div className="grid grid-cols-1 gap-6">
          {resourceCards.map((card: any, i: number) => {
            // Get appropriate icon based on content
            const getResourceIcon = () => {
              const content = `${card.heading} ${card.description}`.toLowerCase();
              if (content.includes('workshop') || content.includes('training')) {
                return Icons.GraduationCap;
              }
              if (content.includes('sandbox') || content.includes('practice')) {
                return Icons.Lightbulb;
              }
              if (content.includes('certification') || content.includes('certificate')) {
                return Icons.Award;
              }
              return Icons.BookOpen;
            };
            
            const ResourceIcon = getResourceIcon();
            
            return (
              <Card key={i} className="group hover:shadow-xl transition-all duration-300 border-2 hover:border-primary/30 bg-gradient-to-br from-card via-card to-primary/5">
                <CardHeader className="pb-3">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="p-2.5 rounded-lg bg-gradient-to-br from-warning/20 to-warning/10 group-hover:from-warning/30 group-hover:to-warning/20 transition-colors">
                      <ResourceIcon className="h-6 w-6 text-warning" />
                    </div>
                    <CardTitle className="text-lg">{card.heading}</CardTitle>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed min-h-[3rem]">
                    {card.description}
                  </p>
                  {card.button && renderComponent(card.button, `${key}-btn-${i}`)}
                </CardContent>
              </Card>
            );
          })}
        </div>
        </section>
      );


    // ========================================================================
    // Chart Components - V2 (labels + series format)
    // ========================================================================

    case 'BarChartV2':
    case 'RadarChartV2':
    case 'PieChartV2':
    case 'RadialChartV2':
      const v2Chart = renderV2Chart(comp, key);
      return (
        <div key={key} className="space-y-4">
          {props.description && (
            <div className="text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border">
              {props.description}
            </div>
          )}
          {v2Chart}
        </div>
      );

    case 'LineChartV2':
      const lineChart = renderV2LineChart(comp, key);
      return (
        <div key={key} className="space-y-4">
          {props.description && (
            <div className="text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border">
              {props.description}
            </div>
          )}
          {lineChart}
        </div>
      );

    case 'AreaChartV2':
      const areaChart = renderV2AreaChart(comp, key);
      return (
        <div key={key} className="space-y-4">
          {props.description && (
            <div className="text-sm text-muted-foreground px-4 py-3 bg-muted/30 rounded-lg border border-border">
              {props.description}
            </div>
          )}
          {areaChart}
        </div>
      );

    case 'RadialProgressChart':
      // Maturity/progress visualization with concentric arcs
      const levels = props.levels || [];
      return (
        <RadialProgressChart
          key={key}
          title={props.title}
          description={props.description}
          levels={levels}
          currentLevel={props.currentLevel}
          targetLevel={props.targetLevel}
        />
      );

    case 'GanttChart':
      // === PROJECT TIMELINE VISUALIZATION ===
      // Render for practice assessments, implementation roadmaps, and innovation analysis
      const isAllowedGanttContext = 
        props.reportType === 'practice' ||
        props.reportType === 'practice-assessment' ||
        props.reportType === 'technology' ||
        (props.title && (
          props.title.toLowerCase().includes('practice') ||
          props.title.toLowerCase().includes('implementation') ||
          props.title.toLowerCase().includes('roadmap') ||
          props.title.toLowerCase().includes('timeline')
        )) ||
        props.context?.reportType === 'practice' ||
        props.context?.reportType === 'technology' ||
        props.fromInnovationAnalysis === true;
      
      if (!isAllowedGanttContext) {
        console.log('[ThesysRenderer] GanttChart skipped - not in allowed context');
        return null;
      }
      
      // Ensure we have some data to render
      if (!props.phases && !props.milestones && !props.sprints && !props.startDate) {
        return (
          <Card key={key}>
            <CardHeader>
              <CardTitle>{props.title || 'Implementation Roadmap (UK)'}</CardTitle>
              {props.description && <CardDescription>{props.description}</CardDescription>}
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Calendar className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">
                  Timeline data is currently being generated. Please refresh or check back later.
                </p>
              </div>
            </CardContent>
          </Card>
        );
      }
      
      return (
        <InteractiveGanttChart
          key={key}
          title={props.title}
          description={props.description}
          phases={props.phases}
          milestones={props.milestones}
          sprints={props.sprints}
          startDate={props.startDate}
          endDate={props.endDate}
        />
      );

    // ========================================================================
    // Mini Chart (compact inline charts)
    // ========================================================================

    case 'MiniChart':
      // Compact sparkline-style chart without card wrapper
      const miniChartData = props.data && props.data.length > 0 
        ? props.data 
        : props.type === 'bar' ? EXAMPLE_BAR_DATA : EXAMPLE_LINE_DATA.map(d => ({ value: d.value }));
      const chartType = props.type || 'line';
      
      return (
        <div key={key} className="w-full h-16">
          <ResponsiveContainer width="100%" height="100%">
            {chartType === 'bar' ? (
              <BarChart data={miniChartData}>
                <Bar dataKey={props.yKey || "value"} fill="hsl(var(--primary))" />
              </BarChart>
            ) : chartType === 'area' ? (
              <AreaChart data={miniChartData}>
                <Area 
                  type="monotone" 
                  dataKey={props.yKey || "value"} 
                  stroke="hsl(var(--primary))" 
                  fill="hsl(var(--primary))"
                  fillOpacity={0.4}
                  strokeWidth={2}
                />
              </AreaChart>
            ) : (
              <LineChart data={miniChartData}>
                <Line 
                  type="monotone" 
                  dataKey={props.yKey || "value"} 
                  stroke="hsl(var(--primary))" 
                  strokeWidth={2}
                  dot={false}
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </div>
      );

    // ========================================================================
    // Table Component
    // ========================================================================

    case 'Table':
      return (
        <div key={key} className="overflow-x-auto">
          <table className="w-full border-collapse">
            <thead>
              <tr className="border-b border-border">
                {props.tableHeader?.rows?.map((header: any, i: number) => (
                  <th key={i} className="px-4 py-3 text-left font-semibold text-sm">
                    {header.children || header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {props.tableBody?.rows?.map((row: any, i: number) => (
                <tr key={i} className="border-b border-border/50 hover:bg-muted/50">
                  {row.children?.map((cell: any, j: number) => (
                    <td key={j} className="px-4 py-3 text-sm">
                      {typeof cell === 'object' && cell.component ? renderComponent(cell, `${key}-cell-${i}-${j}`) : cell}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

    // ========================================================================
    // Layout Components
    // ========================================================================

    case 'Layout':
      const layoutVariant = props.children?.variant;
      const rows = props.children?.rows || [];
      
      return (
        <div key={key} className="space-y-4">
          {rows.map((row: any, i: number) => (
            <div key={i} className="space-y-8">
              {/* Pair headerLeft with mediumLeft */}
              {(row.headerLeft || row.mediumLeft) && (
                <div className="space-y-4">
                  {row.headerLeft && renderComponent(row.headerLeft, `${key}-hl-${i}`)}
                  {row.mediumLeft && row.mediumLeft.map((item: any, j: number) => (
                    <div key={j}>{renderComponent(item, `${key}-ml-${i}-${j}`)}</div>
                  ))}
                </div>
              )}
              
              {/* Pair headerRight with mediumRight */}
              {(row.headerRight || row.mediumRight) && (
                <div className="space-y-4">
                  {row.headerRight && renderComponent(row.headerRight, `${key}-hr-${i}`)}
                  {row.mediumRight && row.mediumRight.map((item: any, j: number) => (
                    <div key={j}>{renderComponent(item, `${key}-mr-${i}-${j}`)}</div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      );

    case 'Grid':
      // FORCE SINGLE COLUMN LAYOUT for better readability and breathing room
      // Multi-column grids make reports feel cramped - stack vertically instead
      
      return (
        <div key={key} className="space-y-8">
          {props.children?.map((child: ThesysComponent, childIndex: number) => (
            <div key={`${key}-grid-${childIndex}`} className="w-full">
              {renderComponent(child, `${key}-grid-child-${childIndex}`)}
            </div>
          ))}
        </div>
      );

    case 'Divider':
    case 'Separator':
      return <Separator key={key} className="my-4" />;

    // ========================================================================
    // Additional Display Components
    // ========================================================================

    case 'Img':
    case 'Image':
      return (
        <div key={key} className="overflow-hidden rounded-lg">
          <img
            src={props.src || props.url}
            alt={props.alt || ''}
            className="w-full h-auto object-cover"
            style={{ aspectRatio: props.aspectRatio || 'auto' }}
          />
        </div>
      );

    case 'ListBlock':
      return (
        <div key={key} className="space-y-2">
          {props.title && <h4 className="font-semibold text-sm mb-3">{props.title}</h4>}
          <ul className="space-y-2">
            {props.items?.map((item: any, i: number) => {
              const ItemIcon = item.icon ? getIconComponent(item.icon) : null;
              return (
              <li key={i} className="flex gap-2">
                  {ItemIcon && <ItemIcon className="h-5 w-5 text-warning mt-0.5 flex-shrink-0" />}
                  <span>{item.text || item}</span>
                </li>
              );
            })}
          </ul>
        </div>
      );

    case 'Steps':
      return (
        <div key={key} className="space-y-4">
          {props.steps?.map((step: any, i: number) => (
            <div key={i} className="flex gap-4">
              <div className="flex flex-col items-center">
                <div className="flex items-center justify-center w-8 h-8 rounded-full bg-primary text-primary-foreground font-semibold">
                  {i + 1}
                </div>
                {i < props.steps.length - 1 && (
                  <div className="w-0.5 h-full min-h-[40px] bg-border mt-2" />
                )}
              </div>
              <div className="flex-1 pb-8">
                <h4 className="font-semibold mb-1">{step.title}</h4>
                {step.description && (
                  <p className="text-sm text-muted-foreground">{step.description}</p>
                )}
                {step.content && renderComponent(step.content, `${key}-step-${i}`)}
              </div>
            </div>
          ))}
        </div>
      );

    case 'Carousel':
      // Simple carousel implementation - can be enhanced with embla-carousel
      return (
        <div key={key} className="space-y-4">
          {props.items?.map((item: ThesysComponent, i: number) => 
            renderComponent(item, `${key}-carousel-${i}`)
          )}
        </div>
      );

    case 'CarouselV2':
      return (
        <Carousel key={key} className="w-full">
          <CarouselContent>
            {props.children?.map((child: ThesysComponent, i: number) => (
              <CarouselItem key={i}>
                {renderComponent(child, `${key}-carousel-v2-${i}`)}
              </CarouselItem>
            ))}
          </CarouselContent>
          <CarouselPrevious />
          <CarouselNext />
        </Carousel>
      );

    case 'DemoAvailability':
      return <DemoAvailabilityCard key={key} data={props.data || props} />;

    case 'CodeBlock':
      return (
        <pre key={key} className="bg-muted p-4 rounded-lg overflow-x-auto">
          <code className="text-sm font-mono">
            {props.code || props.children}
          </code>
        </pre>
      );

    // ========================================================================
    // Form Elements
    // ========================================================================

    case 'Input':
    case 'TextField':
      return (
        <div key={key} className="space-y-2">
          {props.label && <Label>{props.label}</Label>}
          <Input
            type={props.type || 'text'}
            placeholder={props.placeholder}
            defaultValue={props.defaultValue}
          />
        </div>
      );

    case 'TextArea':
      return (
        <div key={key} className="space-y-2">
          {props.label && <Label>{props.label}</Label>}
          <Textarea
            placeholder={props.placeholder}
            defaultValue={props.defaultValue}
            rows={props.rows || 4}
          />
        </div>
      );

    case 'Select':
      return (
        <div key={key} className="space-y-2">
          {props.label && <Label>{props.label}</Label>}
          <Select defaultValue={props.defaultValue}>
            <SelectTrigger>
              <SelectValue placeholder={props.placeholder} />
            </SelectTrigger>
            <SelectContent>
              {props.options?.map((option: any, i: number) => (
                <SelectItem key={i} value={option.value || option}>
                  {option.label || option}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      );

    case 'RadioGroup':
      return (
        <div key={key} className="space-y-2">
          {props.label && <Label>{props.label}</Label>}
          <RadioGroup defaultValue={props.defaultValue}>
            {props.options?.map((option: any, i: number) => (
              <div key={i} className="flex items-center space-x-2">
                <RadioGroupItem value={option.value || option} id={`${key}-${i}`} />
                <Label htmlFor={`${key}-${i}`}>{option.label || option}</Label>
              </div>
            ))}
          </RadioGroup>
        </div>
      );

    case 'Checkbox':
      return (
        <div key={key} className="flex items-center space-x-2">
          <Checkbox id={`checkbox-${key}`} defaultChecked={props.defaultChecked} />
          {props.label && <Label htmlFor={`checkbox-${key}`}>{props.label}</Label>}
        </div>
      );

    case 'Switch':
    case 'Toggle':
      return (
        <div key={key} className="flex items-center space-x-2">
          <Switch id={`switch-${key}`} defaultChecked={props.defaultChecked} />
          {props.label && <Label htmlFor={`switch-${key}`}>{props.label}</Label>}
        </div>
      );

    case 'Slider':
      return (
        <div key={key} className="space-y-2">
          {props.label && <Label>{props.label}</Label>}
          <Slider
            defaultValue={[props.defaultValue || 50]}
            max={props.max || 100}
            min={props.min || 0}
            step={props.step || 1}
          />
        </div>
      );

    // ========================================================================
    // Trigger Components
    // ========================================================================

    case 'Button':
      const ButtonIcon = props.icon ? getIconComponent(props.icon) : null;
      const handleButtonClick = () => {
        if (props.action?.type === 'open_url' && props.action?.props?.url) {
          // Open URL in new tab (browser only)
          (globalThis as any).window?.open?.(props.action.props.url, '_blank', 'noopener,noreferrer');
        } else {
          // Placeholder button - show toast explaining it's an example
          console.log('[ThesysRenderer] Button clicked but no action configured:', props.text);
        }
      };
      return (
        <Button
          key={key}
          variant={props.variant || 'default'}
          size={props.size || 'default'}
          onClick={handleButtonClick}
          disabled={!props.action?.type}
          className={!props.action?.type ? 'opacity-60 cursor-not-allowed' : ''}
        >
          {ButtonIcon && <ButtonIcon className="mr-2 h-4 w-4" />}
          {props.text || props.children}
        </Button>
      );

    case 'ButtonGroup':
      const isVertical = props.variant === 'vertical';
      return (
        <div 
          key={key} 
          className={isVertical ? "flex flex-col gap-2" : "flex flex-wrap gap-2"}
        >
          {props.children?.map((child: ThesysComponent, i: number) => 
            renderComponent(child, `${key}-btn-${i}`)
          )}
        </div>
      );

    case 'FollowupBlock':
      return (
        <div key={key} className="flex flex-wrap gap-2 mt-4">
          {props.suggestions?.map((suggestion: any, i: number) => (
            <Button key={i} variant="outline" size="sm">
              {suggestion.text || suggestion}
            </Button>
          ))}
        </div>
      );

    case 'SwitchGroup':
      return (
        <div key={key} className="space-y-3">
          {props.label && <Label>{props.label}</Label>}
          {props.items?.map((item: any, i: number) => (
            <div key={i} className="flex items-center justify-between">
              <Label htmlFor={`switch-${key}-${i}`}>{item.label}</Label>
              <Switch id={`switch-${key}-${i}`} defaultChecked={item.defaultChecked} />
            </div>
          ))}
        </div>
      );

    case 'ToggleGroup':
      return (
        <div key={key} className="flex flex-wrap gap-2">
          {props.items?.map((item: any, i: number) => (
            <Button key={i} variant="outline" size="sm">
              {item.text || item}
            </Button>
          ))}
        </div>
      );

    // ========================================================================
    // Additional Chart Types
    // ========================================================================

    case 'RadialChart':
    case 'RadialBarChart':
      const radialData = props.data || [];
      const radialColors = [
        '#4285f4',  // Blue
        '#34a853',  // Green
        '#ea8c00',  // Orange
        '#9aa0a6',  // Grey
        '#fbbc04',  // Yellow
      ];
      
      return (
        <Card key={key} className="report-section">
          {props.title && (
            <CardHeader>
              <CardTitle className="text-lg">{props.title}</CardTitle>
              {props.subtitle && (
                <p className="text-sm text-muted-foreground">{props.subtitle}</p>
              )}
            </CardHeader>
          )}
          <CardContent className="h-[400px] p-chart pt-chart-top flex items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <RadialBarChart
                innerRadius="10%"
                outerRadius="90%"
                data={radialData}
                startAngle={90}
                endAngle={-270}
                barSize={radialData.length > 0 ? Math.max(10, Math.floor(280 / radialData.length)) : 20}
              >
                <PolarGrid 
                  stroke="hsl(var(--border))" 
                  strokeOpacity={0.3}
                />
                <RadialBar
                  dataKey={props.valueKey || "value"}
                  cornerRadius={8}
                  background={{ fill: 'hsl(var(--muted))' }}
                >
                  {radialData.map((_: any, index: number) => (
                    <Cell key={`cell-${index}`} fill={radialColors[index % radialColors.length]} />
                  ))}
                </RadialBar>
                <Legend 
                  iconSize={10}
                  layout="horizontal"
                  verticalAlign="bottom"
                  align="center"
                  wrapperStyle={{ paddingTop: '20px', color: 'hsl(var(--foreground))' }}
                />
                <Tooltip 
                  contentStyle={{
                    backgroundColor: 'hsl(var(--popover))',
                    border: '1px solid hsl(var(--border))',
                    borderRadius: '0.5rem',
                    color: 'hsl(var(--popover-foreground))',
                    padding: '8px 12px'
                  }}
                  labelStyle={{ color: 'hsl(var(--popover-foreground))', fontWeight: 600 }}
                  formatter={(value: number) => (typeof value === "number" ? value.toFixed(0) : value)}
                />
              </RadialBarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      );

    case 'AdoptionCurves':
      // Handle missing data gracefully
      if (!props.analysis && !props.benchmarkAnalysis) {
        return (
          <Card key={key}>
            <CardHeader>
              <CardTitle>{props.title || 'Adoption Analysis'}</CardTitle>
              {props.description && <CardDescription>{props.description}</CardDescription>}
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 space-y-3">
                <Icons.LineChart className="h-12 w-12 mx-auto text-muted-foreground/50" />
                <p className="text-muted-foreground">
                  Adoption curve analysis is being generated. Check back shortly.
                </p>
              </div>
            </CardContent>
          </Card>
        );
      }
      return (
        <AdoptionCurves
          key={key}
          analysis={props.analysis}
          benchmarkAnalysis={props.benchmarkAnalysis}
          title={props.title}
          description={props.description}
        />
      );

    // ========================================================================
    // Unknown Component
    // ========================================================================

    default:
      // Handle demo_availability when it appears as raw data
      if (typeof comp === 'object' && comp !== null && 'demo_availability' in comp) {
        return renderComponent(
          { 
            component: 'DemoAvailability', 
            props: { data: (comp as any).demo_availability } 
          },
          key
        );
      }
      
      // Special handling for Form components with helpful message
      if (component === 'Form') {
        console.warn('[ThesysRenderer] Form component detected - this should not appear in read-only reports');
        return (
          <Alert key={key} className="my-4" variant="default">
            <AlertTitle className="flex items-center gap-2">
              <Icons.AlertCircle className="h-4 w-4" />
              Interactive Component Removed
            </AlertTitle>
            <AlertDescription>
              This report contained an interactive form that has been removed. 
              Reports are display-only and cannot include form inputs or submission buttons.
              {props.name && <span className="block mt-2 text-xs text-muted-foreground">Form identifier: <code>{props.name}</code></span>}
            </AlertDescription>
          </Alert>
        );
      }
      
      // Silently skip unknown components (log for debugging only)
      console.debug(`[ThesysRenderer] Skipping unknown component: ${component}`, { props });
      return null;
  }
}

// ============================================================================
// Helper: Split text into readable paragraphs
// ============================================================================

function splitIntoParagraphs(text: string): string[] {
  if (!text || typeof text !== 'string') return [];
  
  // Split on double newlines first
  let paragraphs = text.split(/\n\n+/).filter(p => p.trim());
  
  // If only one paragraph and it's long, try to split at sentence boundaries
  if (paragraphs.length === 1 && paragraphs[0].length > 200) {
    const sentences = paragraphs[0].match(/[^.!?]+[.!?]+\s*/g) || [paragraphs[0]];
    paragraphs = [];
    let currentParagraph = '';
    
    for (const sentence of sentences) {
      if (currentParagraph.length + sentence.length > 200 && currentParagraph.length > 0) {
        paragraphs.push(currentParagraph.trim());
        currentParagraph = sentence;
      } else {
        currentParagraph += sentence;
      }
    }
    if (currentParagraph.trim()) {
      paragraphs.push(currentParagraph.trim());
    }
  }
  
  return paragraphs.length > 0 ? paragraphs : [text];
}

// Format markdown content with proper paragraph breaks
function formatMarkdownWithParagraphs(text: string): string {
  if (!text || typeof text !== 'string') return '';
  
  // Convert literal \n escape sequences to actual newlines
  let processed = text.replace(/\\n/g, '\n');
  
  // Convert literal \* to actual asterisks for markdown lists
  processed = processed.replace(/\\\*/g, '*');
  
  // If text already has double newlines, it's already formatted
  if (processed.includes('\n\n')) {
    return processed;
  }
  
  // Split into paragraphs and rejoin with double newlines
  const paragraphs = splitIntoParagraphs(processed);
  return paragraphs.join('\n\n');
}

// ============================================================================
// Helper: Group components into logical sections (Header + Content)
// ============================================================================

function groupComponentsIntoSections(components: ThesysComponent[], isComparisonReport: boolean = false): Array<{
  header: ThesysComponent | null;
  content: ThesysComponent[];
}> {
  const sections: Array<{ header: ThesysComponent | null; content: ThesysComponent[] }> = [];
  let currentSection: { header: ThesysComponent | null; content: ThesysComponent[] } | null = null;
  let skipUntilNextHeader = false; // Flag to skip content after a filtered header
  
  // Helper to check if content is case study related
  // For comparison reports, we KEEP case studies as they're legitimate vendor examples
  const isCaseStudyContent = (comp: ThesysComponent): boolean => {
    // Don't filter case studies in comparison reports - they're legitimate vendor examples
    if (isComparisonReport) return false;
    
    if (!comp || !comp.component) return false;
    const text = String(
      comp.props?.text || 
      comp.props?.textMarkdown || 
      comp.props?.children || 
      comp.props?.title ||
      comp.props?.subtitle ||
      ''
    ).toLowerCase();
    return text.includes('case study') || 
           text.includes('case studies') || 
           text.includes('retailsecure') ||
           text.includes('globalbank') ||
           text.includes('manufacturing ltd');
  };
  
  for (const comp of components) {
    // Skip null/undefined components
    if (!comp || !comp.component) continue;
    
    // If this is a Card with children, render it standalone (don't duplicate children)
    if (comp.component === 'Card' && comp.props?.children) {
      // Check if Card contains case study content
      const cardChildren = comp.props.children || [];
      const hasCaseStudy = cardChildren.some((child: ThesysComponent) => isCaseStudyContent(child));
      if (hasCaseStudy) {
        console.log('[ThesysRenderer] Filtering out Card with case study content');
        continue;
      }
      
      if (currentSection) {
        sections.push(currentSection);
        currentSection = null;
      }
      skipUntilNextHeader = false;
      sections.push({ header: null, content: [comp] });
      continue;
    }
    
    // Filter out Case Study sections (hallucinated content) - but KEEP for comparison reports
    const isHeader = comp.component === 'Header' || comp.component === 'CardHeader';
    
    if (isHeader && !isComparisonReport) {
      skipUntilNextHeader = false; // Reset flag on any new header
      
      if (comp.props?.title) {
        const title = String(comp.props.title).toLowerCase();
        if (title.includes('case study') || title.includes('case studies') || title.includes('real-world')) {
          console.log('[ThesysRenderer] Filtering out hallucinated Case Study section:', comp.props.title);
          skipUntilNextHeader = true; // Skip all content until next header
          continue;
        }
      }
    } else if (isHeader && isComparisonReport) {
      skipUntilNextHeader = false; // Reset but don't filter
    }
    
    // Skip content if we're in a case study section (only for non-comparison reports)
    if (skipUntilNextHeader && !isHeader && !isComparisonReport) {
      console.log('[ThesysRenderer] Skipping content in case study section');
      continue;
    }
    
    // Skip individual case study content (already handled by isCaseStudyContent which checks isComparisonReport)
    if (isCaseStudyContent(comp)) {
      console.log('[ThesysRenderer] Filtering out case study content');
      continue;
    }
    
    if (isHeader && comp.props?.title) {
      // Start new section with this header
      if (currentSection) {
        // Only push section if it has content (header without content is useless)
        if (currentSection.content.length > 0) {
          sections.push(currentSection);
        } else if (currentSection.header) {
          console.log('[ThesysRenderer] Dropping header-only section:', currentSection.header.props?.title);
        }
      }
      currentSection = { header: comp, content: [] };
    } else if (currentSection) {
      // Add to current section's content
      currentSection.content.push(comp);
    } else {
      // No header yet - create a standalone section without header
      sections.push({ header: null, content: [comp] });
    }
  }
  
  // Push final section only if it has content
  if (currentSection && currentSection.content.length > 0) {
    sections.push(currentSection);
  }
  
  return sections;
}

// ============================================================================
// Helper: Render a grouped section card
// ============================================================================

function renderSectionCard(
  section: { header: ThesysComponent | null; content: ThesysComponent[] },
  index: number
): React.ReactNode {
  const { header, content } = section;
  
  // Helper to check for case study content
  const isCaseStudyText = (text: string): boolean => {
    const lower = text.toLowerCase();
    return lower.includes('case study') || 
           lower.includes('case studies') || 
           lower.includes('retailsecure') ||
           lower.includes('globalbank') ||
           lower.includes('manufacturing ltd');
  };
  
  // Filter out Case Study content from the section
  const filteredContent = content.filter(comp => {
    if (!comp || !comp.component) return false;
    
    // Skip Paragraph content that mentions case studies
    if (comp.component === 'Paragraph' || comp.component === 'TextContent') {
      const text = String(comp.props?.text || comp.props?.textMarkdown || comp.props?.children || '');
      if (isCaseStudyText(text)) {
        console.log('[ThesysRenderer] Filtering case study paragraph');
        return false;
      }
    }
    return true;
  });
  
  // If no content left after filtering, don't render anything
  if (filteredContent.length === 0) {
    return null;
  }
  
  // If no header, wrap standalone content in a card for consistent styling
  if (!header) {
    // Check if content is just paragraphs - wrap in a card
    const hasMeaningfulContent = filteredContent.some(comp => 
      comp.component === 'Paragraph' || comp.component === 'TextContent'
    );
    
    if (hasMeaningfulContent) {
      return (
        <Card key={`section-${index}`} className="overflow-hidden">
          <CardContent className="pt-6">
            <div className="prose prose-lg max-w-none space-y-6 prose-p:leading-8 prose-p:mb-6">
              {filteredContent.map((comp, i) => renderComponent(comp, `section-${index}-content-${i}`))}
            </div>
          </CardContent>
        </Card>
      );
    }
    
    return (
      <div key={`section-${index}`} className="space-y-4">
        {filteredContent.map((comp, i) => renderComponent(comp, `section-${index}-content-${i}`))}
      </div>
    );
  }
  
  const headerProps = header.props || {};
  
  // Helper to check if a component is a chart
  const isChartComponent = (componentName: string): boolean => {
    return componentName.includes('Chart') || 
           componentName === 'BarChartV2' || 
           componentName === 'LineChartV2' ||
           componentName === 'AreaChartV2' ||
           componentName === 'PieChartV2' ||
           componentName === 'RadarChartV2' ||
           componentName === 'RadialChartV2';
  };

  // Helper to check if a chart has valid data
  const hasValidChartData = (comp: ThesysComponent): boolean => {
    if (!isChartComponent(comp.component)) return true;
    const chartData = comp.props?.chartData?.data;
    if (!chartData) return false;
    if (Array.isArray(chartData)) return chartData.length > 0;
    // Check for object format {labels, series}
    if (chartData.labels && chartData.series) return chartData.labels.length > 0;
    return Object.keys(chartData).length > 0;
  };
  
  // Check if content already has a numbered section MarkdownV2 (which renders its own title)
  const hasNumberedSectionMarkdown = filteredContent.some(comp => {
    if (comp.component === 'Markdown' || comp.component === 'MarkdownV2') {
      const text = comp.props?.content || comp.props?.text || comp.props?.children || comp.props?.textMarkdown || '';
      return /^##\s*\d+\.\s+/.test(text);
    }
    return false;
  });
  
  // If content has numbered section markdown, don't render header (it would duplicate)
  if (hasNumberedSectionMarkdown) {
    return (
      <div key={`section-${index}`} className="space-y-4">
        {filteredContent.map((comp, i) => renderComponent(comp, `section-${index}-content-${i}`))}
      </div>
    );
  }
  
  // Separate paragraphs from other content (charts, tables, lists, etc.)
  const paragraphContent: ThesysComponent[] = [];
  const otherContent: ThesysComponent[] = [];
  
  for (const comp of filteredContent) {
    if (comp.component === 'Paragraph' || comp.component === 'TextContent') {
      paragraphContent.push(comp);
    } else {
      otherContent.push(comp);
    }
  }
  
  // Check if charts have valid data - if not, show placeholder
  const chartsWithData = otherContent.filter(comp => {
    if (isChartComponent(comp.component)) {
      return hasValidChartData(comp);
    }
    return true;
  });
  
  const chartsWithoutData = otherContent.filter(comp => 
    isChartComponent(comp.component) && !hasValidChartData(comp)
  );
  
  // Extract section number if present (e.g., "1. Core Architecture" -> 1)
  const titleText = headerProps.title || '';
  const sectionNumberMatch = titleText.match(/^(\d+)\.\s*/);
  const sectionNumber = sectionNumberMatch ? parseInt(sectionNumberMatch[1]) : null;
  const titleWithoutNumber = sectionNumber ? titleText.replace(/^\d+\.\s*/, '') : titleText;
  
  // Choose gradient colors based on section number for visual variety
  const gradientVariants = [
    'from-violet-500/20 via-purple-500/10 to-transparent',
    'from-blue-500/20 via-cyan-500/10 to-transparent',
    'from-emerald-500/20 via-teal-500/10 to-transparent',
    'from-amber-500/20 via-orange-500/10 to-transparent',
    'from-rose-500/20 via-pink-500/10 to-transparent',
    'from-indigo-500/20 via-blue-500/10 to-transparent',
    'from-teal-500/20 via-emerald-500/10 to-transparent',
    'from-fuchsia-500/20 via-purple-500/10 to-transparent',
    'from-sky-500/20 via-blue-500/10 to-transparent',
  ];
  
  const accentVariants = [
    'from-violet-500 to-purple-600',
    'from-blue-500 to-cyan-600',
    'from-emerald-500 to-teal-600',
    'from-amber-500 to-orange-600',
    'from-rose-500 to-pink-600',
    'from-indigo-500 to-blue-600',
    'from-teal-500 to-emerald-600',
    'from-fuchsia-500 to-purple-600',
    'from-sky-500 to-blue-600',
  ];
  
  const variantIndex = sectionNumber ? (sectionNumber - 1) % gradientVariants.length : index % gradientVariants.length;
  const bgGradient = gradientVariants[variantIndex];
  const accentGradient = accentVariants[variantIndex];
  
  return (
    <Card key={`section-${index}`} className="overflow-hidden pdf-no-break border-0 shadow-lg">
      <CardHeader className={`relative bg-gradient-to-r ${bgGradient} border-b border-border/20 py-6`}>
        {/* Decorative background pattern */}
        <div className="absolute inset-0 opacity-[0.03]" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23000000' fill-opacity='1'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
        }} />
        
        {headerProps.title && (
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
        )}
        
        {headerProps.subtitle && (
          <CardDescription className="text-base mt-4 text-foreground/70 max-w-prose ml-16">
            {headerProps.subtitle}
          </CardDescription>
        )}
      </CardHeader>
      
      <CardContent className="pt-6 space-y-6">
        {/* Render paragraph text inside the card with proper text wrapping */}
        {paragraphContent.length > 0 && (
          <div className="prose prose-lg max-w-none space-y-6 prose-p:leading-8 prose-p:mb-6">
            {paragraphContent.map((comp, i) => {
              const text = comp.props?.text || comp.props?.textMarkdown || comp.props?.children || '';
              const paragraphs = splitIntoParagraphs(text);
              return (
                <div key={`para-${i}`} className="space-y-6">
                  {paragraphs.map((p, j) => (
                    <p key={j} className="text-muted-foreground leading-8 break-words">{p}</p>
                  ))}
                </div>
              );
            })}
          </div>
        )}
        
        {/* Render other content (tables, charts, lists, etc.) */}
        {chartsWithData.length > 0 && (
          <div className="space-y-6">
            {chartsWithData.map((comp, i) => renderComponent(comp, `section-${index}-other-${i}`))}
          </div>
        )}
        
        {/* Show placeholder for charts without data */}
        {chartsWithoutData.length > 0 && paragraphContent.length === 0 && chartsWithData.length === 0 && (
          <div className="py-8 text-center">
            <div className="text-4xl mb-4">📊</div>
            <p className="text-muted-foreground">Chart data not available for this section</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ============================================================================
// Main Export
// ============================================================================

// Helper to extract SocialSentiment from markdown anywhere in the data
function extractSocialSentimentFromData(data: any): { positive: any[]; negative: any[]; neutral: any[] } | null {
  const sentimentData: { positive: any[]; negative: any[]; neutral: any[] } = {
    positive: [],
    negative: [],
    neutral: []
  };
  
  const processMarkdown = (content: string) => {
    if (!content || typeof content !== 'string') return;
    
    // Check for SocialSentimentCard block
    const tagMatch = content.match(/<SocialSentimentCard>([\s\S]*?)<\/SocialSentimentCard>/);
    if (!tagMatch) return;
    
    const contentToParse = tagMatch[1];
    console.info('[ThesysRenderer] Found SocialSentimentCard block, parsing...');
    
    // Split by sentiment headings (### Positive Sentiment, ### Negative Sentiment, ### Neutral Sentiment)
    const positiveMatch = contentToParse.match(/###\s*Positive\s+Sentiment\s*([\s\S]*?)(?=###\s*(?:Negative|Neutral)\s+Sentiment|$)/i);
    const negativeMatch = contentToParse.match(/###\s*Negative\s+Sentiment\s*([\s\S]*?)(?=###\s*(?:Positive|Neutral)\s+Sentiment|$)/i);
    const neutralMatch = contentToParse.match(/###\s*Neutral\s+Sentiment\s*([\s\S]*?)(?=###\s*(?:Positive|Negative)\s+Sentiment|$)/i);
    
    const extractQuotes = (sectionContent: string | undefined, sentimentType: 'positive' | 'negative' | 'neutral') => {
      if (!sectionContent) return;
      
      // Match list items with quotes: - "quote text" - *Source*
      // Handle both straight quotes and smart quotes, and various dash types
      const lines = sectionContent.split('\n');
      
      for (const line of lines) {
        // Match: - "quote" - *source* OR - "quote" - source
        const match = line.match(/^[-•]\s*[""](.+?)[""][\s]*[-–—][\s]*\*?([^*\n]+)\*?$/);
        if (match) {
          const quote = match[1]?.trim();
          const source = match[2]?.trim();
          
          if (quote && quote.length > 10) {
            sentimentData[sentimentType].push({
              text: quote,
              quote,
              source,
              upvotes: 0
            });
          }
        }
      }
    };
    
    extractQuotes(positiveMatch?.[1], 'positive');
    extractQuotes(negativeMatch?.[1], 'negative');
    extractQuotes(neutralMatch?.[1], 'neutral');
  };
  
  // Recursively search for markdown content
  const searchData = (obj: any) => {
    if (!obj) return;
    if (typeof obj === 'string') {
      processMarkdown(obj);
      return;
    }
    if (Array.isArray(obj)) {
      obj.forEach(searchData);
      return;
    }
    if (typeof obj === 'object') {
      // Check common markdown field names
      if (obj.content && typeof obj.content === 'string') processMarkdown(obj.content);
      if (obj.markdown && typeof obj.markdown === 'string') processMarkdown(obj.markdown);
      if (obj.text && typeof obj.text === 'string') processMarkdown(obj.text);
      if (obj.body && typeof obj.body === 'string') processMarkdown(obj.body);
      
      // Recurse into nested structures
      Object.values(obj).forEach(searchData);
    }
  };
  
  searchData(data);
  
  const hasData = sentimentData.positive.length > 0 || sentimentData.negative.length > 0 || sentimentData.neutral.length > 0;
  
  if (hasData) {
    console.info('[ThesysRenderer] Extracted SocialSentiment from markdown:', {
      positive: sentimentData.positive.length,
      negative: sentimentData.negative.length,
      neutral: sentimentData.neutral.length
    });
  } else {
    console.info('[ThesysRenderer] No SocialSentiment data extracted');
  }
  
  return hasData ? sentimentData : null;
}

export function ThesysRenderer({ data }: ThesysRendererProps) {
  console.log('[ThesysRenderer] Starting render with data:', JSON.stringify(data).slice(0, 500));
  
  // Extract sentiment from any markdown in the data
  const extractedSentiment = extractSocialSentimentFromData(data);
  
  // Check if data is an array of components
  const isArrayFormat = Array.isArray(data);
  
  // If array format, use smart section grouping
  if (isArrayFormat) {
    console.log('[ThesysRenderer] Rendering array of', data.length, 'components with section grouping');
    
    const sections = groupComponentsIntoSections(data);
    
    return (
      <div className="report-canvas">
        <div className="report-body space-y-8">
          {sections.map((section, index) => renderSectionCard(section, index))}
          {/* Render extracted sentiment as standalone section */}
          {extractedSentiment && (
            <div className="mt-8">
              {renderComponent(
                { 
                  component: 'SocialSentiment', 
                  props: { data: extractedSentiment } 
                },
                'extracted-sentiment'
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
  
  // Check if data is in _type format ({ _type: "root", children: [...] })
  // This format is used by comparison reports and needs conversion
  if (typeof data === 'object' && data !== null && '_type' in data && 'children' in data) {
    console.log('[ThesysRenderer] Converting _type format to component format');
    const rootData = data as { _type: string; children: any[]; [key: string]: any };
    
    // Render children directly using renderComponent which handles _type format
    return (
      <div className="report-canvas">
        <div className="report-body space-y-8">
          {rootData.children.map((child: any, index: number) => (
            <div key={`root-child-${index}`}>
              {renderComponent(child, `root-child-${index}`)}
            </div>
          ))}
          {/* Render extracted sentiment as standalone section */}
          {extractedSentiment && (
            <div className="mt-8">
              {renderComponent(
                { 
                  component: 'SocialSentiment', 
                  props: { data: extractedSentiment } 
                },
                'extracted-sentiment-type'
              )}
            </div>
          )}
        </div>
      </div>
    );
  }
  
  // Check if data is in props.sections format (from Gemini with grounding)
  // This format has { props: { sections: [...] } } at the root level
  if (typeof data === 'object' && data !== null && 'props' in data && !('_type' in data)) {
    const propsData = data as unknown as { props: { sections?: any[]; children?: any[]; layout?: string } };
    const sections = propsData.props?.sections || propsData.props?.children || [];
    
    if (Array.isArray(sections) && sections.length > 0) {
      console.log('[ThesysRenderer] Rendering props.sections format with', sections.length, 'sections');
      
      // Detect if this is a comparison report by checking for comparison-specific components
      const isComparisonReport = sections.some((section: any) => {
        const children = section.props?.children || [];
        return children.some((child: any) => 
          child.component === 'TechFitMap' || 
          child.component === 'ValueMap' ||
          child.props?.items?.some?.((item: any) => 
            Object.keys(item).filter(k => k !== 'name' && k !== 'description' && typeof item[k] === 'number').length >= 2
          )
        );
      });
      
      // Flatten sections into components for rendering
      const allComponents: any[] = [];
      sections.forEach((section: any) => {
        if (section.props?.children) {
          allComponents.push(...section.props.children);
        } else if (section.component) {
          allComponents.push(section);
        } else {
          allComponents.push(section);
        }
      });
      
      if (allComponents.length > 0) {
        // Pass isComparisonReport to keep case studies for comparison reports
        const groupedSections = groupComponentsIntoSections(allComponents, isComparisonReport);
        
        return (
          <div className="report-canvas">
            <div className="report-body space-y-8">
              {groupedSections.map((section, index) => renderSectionCard(section, index))}
              {/* Render extracted sentiment as standalone section */}
              {extractedSentiment && (
                <div className="mt-8">
                  {renderComponent(
                    { 
                      component: 'SocialSentiment', 
                      props: { data: extractedSentiment } 
                    },
                    'extracted-sentiment-props'
                  )}
                </div>
              )}
            </div>
          </div>
        );
      }
    }
  }
  
  // Standard object format with { component: ... }
  const normalizedData = data as { component: ThesysComponent };
  
  // Filter out empty sections to avoid showing blank content
  const filteredData = filterEmptySections(normalizedData);
  
  if (!filteredData || !hasComponentContent(filteredData.component)) {
    return (
      <div className="flex items-center justify-center p-12 text-center">
        <div className="space-y-4">
          <div className="text-4xl">📊</div>
          <h3 className="text-lg font-semibold text-foreground">No content available</h3>
          <p className="text-sm text-muted-foreground max-w-md">
            This report section doesn't have enough data to display. 
            Try adding more context or selecting different report sections.
          </p>
        </div>
      </div>
    );
  }
  
  console.log('[ThesysRenderer] About to apply inlineChartPlaceholders');
  // Apply client-side chart placeholder replacement
  const processedData = {
    ...filteredData,
    component: inlineChartPlaceholders(filteredData.component)
  };
  console.log('[ThesysRenderer] After inlineChartPlaceholders');
  
  // Check for root-level metadata (demo_availability, partners, innovation_analysis, sentiment, etc.)
  const hasRootLevelDemo = (data as any).demo_availability && typeof (data as any).demo_availability === 'object';
  const hasInnovationAnalysis = (data as any).innovation_analysis && 
                                typeof (data as any).innovation_analysis === 'object' &&
                                Array.isArray((data as any).innovation_analysis.models) &&
                                (data as any).innovation_analysis.models.length > 0;
  const hasRootSentiment = (data as any).sentiment && 
                           typeof (data as any).sentiment === 'object' &&
                           ((data as any).sentiment.positive || (data as any).sentiment.negative);
  
  return (
    <div className="report-canvas">
      <div className="report-body max-w-4xl mx-auto px-4 space-y-12">
        {renderComponent(processedData.component, 'root')}
        
        {/* Render Innovation Analysis Section (Perplexity-powered models) */}
        {hasInnovationAnalysis && (
          <div className="my-12 space-y-8">
            <div className="text-center space-y-2">
              <h2 className="text-3xl font-bold">
                {(data as any).innovation_analysis.title || 'Innovation & Strategic Analysis'}
              </h2>
              {(data as any).innovation_analysis.subtitle && (
                <p className="text-muted-foreground">{(data as any).innovation_analysis.subtitle}</p>
              )}
            </div>
            <div className="space-y-8">
              {(data as any).innovation_analysis.models.map((model: any, index: number) => (
                <div key={`innovation-${index}`}>
                  {renderComponent(
                    { 
                      component: model.component, 
                      props: { ...model, fromInnovationAnalysis: true, reportType: 'technology' } 
                    },
                    `innovation-${index}`
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Render root-level sentiment if present */}
        {hasRootSentiment && (
          <div className="mt-8">
            {renderComponent(
              { 
                component: 'SocialSentiment', 
                props: { data: (data as any).sentiment } 
              },
              'root-sentiment'
            )}
          </div>
        )}
        
        {/* Render extracted sentiment from markdown if no root sentiment */}
        {!hasRootSentiment && extractedSentiment && (
          <div className="mt-8">
            {renderComponent(
              { 
                component: 'SocialSentiment', 
                props: { data: extractedSentiment } 
              },
              'extracted-sentiment-standard'
            )}
          </div>
        )}
        
        {/* Render root-level demo_availability if present */}
        {hasRootLevelDemo && (
          <div className="mt-6">
            {renderComponent(
              { 
                component: 'DemoAvailability', 
                props: { data: (data as any).demo_availability } 
              },
              'root-demo-availability'
            )}
          </div>
        )}
      </div>
    </div>
  );
}
