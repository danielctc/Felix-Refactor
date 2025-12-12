/**
 * Chart requirements prompt generator
 * Generates dynamic chart requirements based on sections and customization
 */

/**
 * Calculate smart chart count based on report type and settings
 */
export function calculateSmartChartCount(
  reportType: string,
  maxDetailLevel?: { chartCount?: string; wordCount?: string; contextDepth?: string },
  sectionCount: number = 10
): number {
  // Base chart count per section
  const basePerSection = 1.2;
  
  // Report type multiplier
  const typeMultipliers: Record<string, number> = {
    comparison: 1.5,
    analysis: 1.3,
    assessment: 1.2,
    standard: 1.0
  };
  
  const typeMultiplier = typeMultipliers[reportType?.toLowerCase()] || 1.0;
  
  // Detail level multiplier
  let detailMultiplier = 1.0;
  if (maxDetailLevel?.chartCount === 'maximum') {
    detailMultiplier = 2.0;
  } else if (maxDetailLevel?.chartCount === 'high') {
    detailMultiplier = 1.5;
  } else if (maxDetailLevel?.chartCount === 'compact') {
    detailMultiplier = 0.5;
  }
  
  // Calculate target with minimum of 5 charts
  const target = Math.max(5, Math.ceil(sectionCount * basePerSection * typeMultiplier * detailMultiplier));
  
  return Math.min(target, 25); // Cap at 25 charts maximum
}

/**
 * Generate chart requirements instructions for the AI model
 */
export function generateChartRequirementsFromSections(
  includedSections: string[],
  detailLevel: string,
  customization?: any
): string {
  const chartMap: Record<string, { type: string; title: string; priority: string; dataPoints: number }[]> = {
    pricing_costs: [
      { type: 'BarChartV2', title: 'Pricing Tiers (£/user/month)', priority: 'required', dataPoints: 3 },
      { type: 'LineChartV2', title: 'TCO Projection (1-3 years)', priority: 'required', dataPoints: 4 }
    ],
    performance: [
      { type: 'LineChartV2', title: 'Latency (p50/p95 in ms)', priority: 'required', dataPoints: 6 },
      { type: 'BarChartV2', title: 'Throughput (req/s)', priority: 'recommended', dataPoints: 4 }
    ],
    reliability_recovery: [
      { type: 'BarChartV2', title: 'SLA & MTTR Metrics', priority: 'required', dataPoints: 3 }
    ],
    security: [
      { type: 'RadarChartV2', title: 'Security Posture', priority: 'recommended', dataPoints: 5 }
    ],
    sentiment_adoption_signals: [
      { type: 'PieChartV2', title: 'Sentiment Distribution', priority: 'required', dataPoints: 3 },
      { type: 'BarChartV2', title: 'Community Activity', priority: 'recommended', dataPoints: 3 }
    ],
    scalability: [
      { type: 'LineChartV2', title: 'Scaling Limits', priority: 'recommended', dataPoints: 4 },
      { type: 'RadialChartV2', title: 'Capacity Utilization', priority: 'recommended', dataPoints: 4 }
    ],
    compliance_data_protection: [
      { type: 'RadarChartV2', title: 'Compliance Coverage', priority: 'recommended', dataPoints: 6 }
    ],
    maturity_assessment: [
      { type: 'RadialChartV2', title: 'Maturity Levels', priority: 'recommended', dataPoints: 4 }
    ]
  };

  const requestedCharts = includedSections.flatMap(section => chartMap[section] || []);
  const requiredCharts = requestedCharts.filter(c => c.priority === 'required');
  const recommendedCharts = requestedCharts.filter(c => c.priority === 'recommended');
  
  // Apply detail level multiplier
  let baseMultiplier = detailLevel === 'comprehensive' ? 1.5 : detailLevel === 'balanced' ? 1 : 0.7;
  
  // Apply maxDetailLevel.chartCount override if provided
  if (customization?.maxDetailLevel?.chartCount) {
    if (customization.maxDetailLevel.chartCount === 'maximum') {
      baseMultiplier = 2.0;
    } else if (customization.maxDetailLevel.chartCount === 'high') {
      baseMultiplier = 1.5;
    }
  }
  
  const targetChartCount = Math.ceil(requestedCharts.length * baseMultiplier);
  
  // Chart styling from customization
  const chartType = customization?.chartStyle?.chartType || 'v2';
  const showGrid = customization?.chartStyle?.showGrid !== false;
  const showLegend = customization?.chartStyle?.showLegend !== false;
  const colorPalette = customization?.chartStyle?.colorPalette || 'default';
  const maxChartsPerSection = customization?.components?.maxChartsPerSection || 5;

  return `
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
CRITICAL VISUALIZATION REQUIREMENTS (PRIORITY: MAXIMUM)
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

TARGET: ${targetChartCount} charts minimum (${requiredCharts.length} required + ${recommendedCharts.length} recommended)
MAX CHARTS PER SECTION: ${maxChartsPerSection}

CHART STYLING REQUIREMENTS:
- Chart Version: ${chartType.toUpperCase()} (use ${chartType === 'v2' ? 'BarChartV2, LineChartV2, AreaChartV2, PieChartV2, RadarChartV2, RadialChartV2' : 'BarChart, LineChart, etc.'})
- Color Palette: ${colorPalette.toUpperCase()}
- Show Grid Lines: ${showGrid ? 'YES' : 'NO'}
- Show Legend: ${showLegend ? 'YES' : 'NO'}
${customization?.chartStyle?.customColors ? `- Custom Colors: ${customization.chartStyle.customColors.join(', ')}` : ''}

REQUIRED CHARTS (MUST INCLUDE):
${requiredCharts.map((c, i) => `
  ${i + 1}. ${c.type}: "${c.title}"
     - Data points: ${c.dataPoints} minimum
     - Format: { data: { labels: [...], series: [{ category: "...", values: [...] }] } }
`).join('')}

RECOMMENDED CHARTS (STRONGLY ENCOURAGED):
${recommendedCharts.map((c, i) => `
  ${i + 1}. ${c.type}: "${c.title}"
`).join('')}

CHART GENERATION RULES:
1. PRIORITIZE CHARTS OVER TEXT - Each chart is worth 500+ words
2. Use real data from context when available
3. Generate realistic estimates when data is missing (mark as "estimated" in metadata)
4. Every chart MUST have:
   - Meaningful title
   - At least ${Math.min(...requestedCharts.map(c => c.dataPoints))} data points
   - Proper labels and series structure
   - Source attribution in metadata
5. Prefer multiple small focused charts over one complex chart
6. Use appropriate chart types for data:
   - Trends over time: LineChartV2, AreaChartV2
   - Comparisons: BarChartV2
   - Distributions/proportions: PieChartV2
   - Multi-dimensional: RadarChartV2
   - Progress/capacity/maturity: RadialChartV2

━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
`;
}
