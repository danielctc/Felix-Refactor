/**
 * Report validation and conditional rendering utilities
 * Handles empty section detection and content validation
 */

export interface SectionValidation {
  key: string;
  hasContent: boolean;
  isEmpty: boolean;
  contentScore: number; // 0-1, how much meaningful content
  chartCount: number;
  textLength: number;
}

/**
 * Check if a Thesys component has meaningful content
 */
export function hasComponentContent(component: any): boolean {
  if (!component || typeof component !== 'object') return false;
  
  const componentType = component.component;
  const props = component.props || {};
  
  // Check different component types
  switch (componentType) {
    case 'TextContent':
      return Boolean(props.textMarkdown?.trim() && props.textMarkdown.length > 10);
    
    case 'InlineHeader':
      // InlineHeader alone is not content - it's just a heading
      // Should be accompanied by actual content
      return false;
    
    case 'Card':
    case 'SectionBlock':
    case 'Accordion':
      const children = props.children || props.sections || [];
      return Array.isArray(children) && children.some(hasComponentContent);
    
    case 'Table':
      return Boolean(props.rows?.length > 0);
    
    case 'List':
    case 'ListBlock':
      return Boolean(props.items?.length > 0 || props.children?.length > 0);
    
    case 'BarChart':
    case 'BarChartV2':
    case 'LineChart':
    case 'LineChartV2':
    case 'AreaChart':
    case 'AreaChartV2':
    case 'RadarChart':
    case 'RadarChartV2':
      const chartData = props.chartData?.data || props.data;
      // Check for valid data: either { labels, series } or direct array for pie charts
      return Boolean(
        (chartData?.labels?.length > 0 && chartData?.series?.length > 0) ||
        (Array.isArray(chartData) && chartData.length > 0)
      );
    
    case 'PieChart':
    case 'PieChartV2':
      const pieData = props.chartData?.data || props.data;
      // Pie charts use direct array format
      return Boolean(Array.isArray(pieData) && pieData.length > 0);
    
    case 'MiniCard':
      return Boolean(props.value || props.title);
    
    case 'MiniCardBlock':
      return Boolean(props.children?.length > 0);
    
    default:
      // Generic check for any component with content
      return Boolean(
        props.content || 
        props.text || 
        props.value || 
        props.children?.length > 0
      );
  }
}

/**
 * Calculate content score for a section
 */
export function calculateSectionScore(section: any): SectionValidation {
  if (!section) {
    return {
      key: 'unknown',
      hasContent: false,
      isEmpty: true,
      contentScore: 0,
      chartCount: 0,
      textLength: 0
    };
  }
  
  let chartCount = 0;
  let textLength = 0;
  let componentCount = 0;
  
  function traverse(comp: any) {
    if (!comp || typeof comp !== 'object') return;
    
    const type = comp.component;
    const props = comp.props || {};
    
    // Count charts
    if (type?.includes('Chart')) {
      chartCount++;
    }
    
    // Count text
    if (props.textMarkdown) {
      textLength += props.textMarkdown.length;
    }
    if (props.text) {
      textLength += props.text.length;
    }
    
    // Count components
    if (type) {
      componentCount++;
    }
    
    // Traverse children
    const children = props.children || props.sections || props.content || [];
    if (Array.isArray(children)) {
      children.forEach(traverse);
    }
  }
  
  traverse(section);
  
  const hasContent = chartCount > 0 || textLength > 50 || componentCount > 2;
  const contentScore = Math.min(1, (chartCount * 0.4 + textLength / 1000 * 0.3 + componentCount / 10 * 0.3));
  
  return {
    key: section.key || 'unknown',
    hasContent,
    isEmpty: !hasContent,
    contentScore,
    chartCount,
    textLength
  };
}

/**
 * Filter out empty sections from a report
 */
export function filterEmptySections(report: any): any {
  if (!report || typeof report !== 'object') return report;
  
  function filterComponent(comp: any): any | null {
    if (!comp || typeof comp !== 'object') return comp;
    
    const props = { ...comp.props };
    
    // Filter children recursively
    if (Array.isArray(props.children)) {
      props.children = props.children
        .map(filterComponent)
        .filter((child: any) => child !== null && hasComponentContent(child));
      
      // If no children remain and this is a container, return null
      if (props.children.length === 0 && 
          ['Card', 'SectionBlock', 'Accordion', 'MiniCardBlock'].includes(comp.component)) {
        return null;
      }
    }
    
    // Filter sections in SectionBlock
    if (Array.isArray(props.sections)) {
      props.sections = props.sections
        .filter((section: any) => {
          const content = section.content || [];
          return Array.isArray(content) && content.some(hasComponentContent);
        });
      
      if (props.sections.length === 0) {
        return null;
      }
    }
    
    return { ...comp, props };
  }
  
  return filterComponent(report);
}

/**
 * Generate section requirements with chart specifications
 */
export interface ChartRequirement {
  type: 'bar' | 'line' | 'pie' | 'radar' | 'area';
  title: string;
  description: string;
  priority: 'required' | 'recommended' | 'optional';
  dataPoints: number; // minimum data points needed
  series: number; // minimum series needed
}

export interface SectionRequirement {
  key: string;
  label: string;
  minTextLength: number;
  charts: ChartRequirement[];
  metrics: string[]; // Required metric keys
  priority: 'required' | 'optional';
}

export const SECTION_REQUIREMENTS: Record<string, SectionRequirement> = {
  identity: {
    key: 'identity',
    label: 'Identity',
    minTextLength: 200,
    charts: [],
    metrics: ['product_name', 'version', 'release_date'],
    priority: 'required'
  },
  pricing_costs: {
    key: 'pricing_costs',
    label: 'Pricing & Costs',
    minTextLength: 300,
    charts: [
      {
        type: 'bar',
        title: 'Pricing Tiers Comparison',
        description: '£/user/month by tier',
        priority: 'required',
        dataPoints: 3,
        series: 1
      },
      {
        type: 'line',
        title: 'TCO Over Time',
        description: '1-year and 3-year TCO',
        priority: 'recommended',
        dataPoints: 4,
        series: 2
      }
    ],
    metrics: ['pricing_per_user_gbp', 'tco_1yr_gbp', 'tco_3yr_gbp'],
    priority: 'required'
  },
  performance: {
    key: 'performance',
    label: 'Performance',
    minTextLength: 250,
    charts: [
      {
        type: 'line',
        title: 'Latency Distribution',
        description: 'p50/p95 latency over time',
        priority: 'required',
        dataPoints: 6,
        series: 2
      },
      {
        type: 'bar',
        title: 'Throughput Comparison',
        description: 'Requests per second',
        priority: 'recommended',
        dataPoints: 4,
        series: 1
      }
    ],
    metrics: ['latency_p50_ms', 'latency_p95_ms', 'throughput_rps'],
    priority: 'required'
  },
  reliability_recovery: {
    key: 'reliability_recovery',
    label: 'Reliability & Recovery',
    minTextLength: 200,
    charts: [
      {
        type: 'bar',
        title: 'SLA Metrics',
        description: 'Uptime percentage and MTTR',
        priority: 'required',
        dataPoints: 3,
        series: 1
      }
    ],
    metrics: ['sla_percentage', 'mttr_hours', 'rto_hours', 'rpo_minutes'],
    priority: 'required'
  },
  security: {
    key: 'security',
    label: 'Security',
    minTextLength: 300,
    charts: [
      {
        type: 'radar',
        title: 'Security Posture',
        description: 'MFA, encryption, audit logs, etc.',
        priority: 'recommended',
        dataPoints: 5,
        series: 1
      }
    ],
    metrics: ['encryption_bits', 'audit_retention_days', 'key_rotation_days'],
    priority: 'required'
  },
  sentiment_adoption_signals: {
    key: 'sentiment_adoption_signals',
    label: 'Sentiment & Adoption',
    minTextLength: 400,
    charts: [
      {
        type: 'pie',
        title: 'Sentiment Distribution',
        description: 'Positive/neutral/negative sentiment',
        priority: 'required',
        dataPoints: 3,
        series: 1
      },
      {
        type: 'bar',
        title: 'Community Activity',
        description: 'GitHub stars, SO questions, Reddit mentions',
        priority: 'recommended',
        dataPoints: 3,
        series: 1
      }
    ],
    metrics: ['sentiment_positive_pct', 'github_stars', 'stackoverflow_questions'],
    priority: 'required'
  }
};

/**
 * Generate chart requirements prompt for Thesys
 */
export function generateChartRequirements(includedSections: string[]): string {
  const requirements = includedSections
    .map(key => SECTION_REQUIREMENTS[key])
    .filter(Boolean)
    .flatMap(section => section.charts);
  
  const requiredCharts = requirements.filter(c => c.priority === 'required');
  const recommendedCharts = requirements.filter(c => c.priority === 'recommended');
  
  return `
CHART REQUIREMENTS (PRIORITY: HIGH)

You MUST include the following charts in the report:

Required Charts (${requiredCharts.length}):
${requiredCharts.map((chart, i) => `
${i + 1}. ${chart.type.toUpperCase()} CHART: "${chart.title}"
   - Description: ${chart.description}
   - Minimum data points: ${chart.dataPoints}
   - Minimum series: ${chart.series}
   - Format: ${chart.type === 'bar' ? 'BarChartV2' : chart.type === 'line' ? 'LineChartV2' : chart.type === 'pie' ? 'PieChartV2' : chart.type === 'radar' ? 'RadarChartV2' : 'AreaChartV2'}
`).join('\n')}

Recommended Charts (${recommendedCharts.length}):
${recommendedCharts.map((chart, i) => `
${i + 1}. ${chart.type.toUpperCase()} CHART: "${chart.title}"
   - Description: ${chart.description}
`).join('\n')}

Total minimum charts: ${requiredCharts.length} required + ${recommendedCharts.length} recommended = ${requirements.length} charts

IMPORTANT: Prioritize charts over text. Each chart provides more value than paragraphs of text.
`;
}
