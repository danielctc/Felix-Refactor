# Chart Optimization & Section Rendering Guide

## Overview

This guide explains how the system decides what charts and sections get rendered, how to maximize chart generation, and how to optimize for token budgets.

## Decision Flow

### 1. Section Selection

```mermaid
graph TD
    A[User selects sections in wizard] --> B[included_sections array]
    B --> C[Control Frame Template<br/>based on detail_level]
    C --> D[Chart Requirements Generator]
    D --> E[Token Budget Optimizer]
    E --> F[Thesys AI generates report]
    F --> G[Empty Section Filter]
    G --> H[Final rendered report]
```

### 2. Chart Requirements System

Located in: `supabase/functions/build/index.ts` → `generateChartRequirementsFromSections()`

**How it works:**

1. **Section Mapping**: Each section has predefined chart requirements
   ```typescript
   pricing_costs: [
     { type: 'BarChartV2', title: 'Pricing Tiers (£/user/month)', priority: 'required', dataPoints: 3 },
     { type: 'LineChartV2', title: 'TCO Projection (1-3 years)', priority: 'required', dataPoints: 4 }
   ]
   ```

2. **Priority Levels**:
   - `required`: MUST be included
   - `recommended`: SHOULD be included if space allows
   - `optional`: Can be added if token budget permits

3. **Dynamic Scaling**: Chart count multiplier based on detail_level
   - `brief`: 0.7x (fewer charts, more concise)
   - `balanced`: 1x (standard chart count)
   - `comprehensive`: 1.5x (maximum charts)

### 3. Token Budget Optimization

Located in: `supabase/functions/build/index.ts` → `generateTokenBudgetInstructions()`

**Budget Allocation:**

```
Total Output Budget: 
- brief: 3000 tokens (~2250 words)
- balanced: 5000 tokens (~3750 words)
- comprehensive: 8000 tokens (~6000 words)

Per Section Allocation:
- Charts: 60% of tokens (PRIORITY)
- Text: 40% of tokens
```

**Optimization Rules:**

1. **Chart-First Approach**: Generate charts before writing text
2. **Compact Text**: Use bullet points and tables instead of paragraphs
3. **No Redundancy**: Don't describe chart data in text (charts are self-explanatory)
4. **Smart Truncation**: If approaching token limit, reduce text before removing charts
5. **Empty Sections**: Omit sections with no data (saves tokens)

### 4. Empty Section Handling

Located in: `src/lib/report-validation.ts`

**Validation Functions:**

```typescript
hasComponentContent(component) // Check if component has meaningful content
filterEmptySections(report)     // Remove empty sections from report tree
calculateSectionScore(section)  // Score section quality (0-1)
```

**Content Detection:**

- **Charts**: Must have `labels.length > 0` AND `series.length > 0`
- **Text**: Must have `> 10 characters`
- **Tables**: Must have `rows.length > 0`
- **MiniCards**: Must have `value` or `title`

**Empty Section Behavior:**

When a section has no content, it's automatically removed from the render tree. The ThesysRenderer shows a friendly "No content available" message only if the entire report is empty.

## Maximizing Chart Generation

### Strategy 1: Explicit Chart Requirements

Add chart requirements per section in the control frame:

```json
{
  "section": "performance",
  "charts": [
    {
      "type": "LineChartV2",
      "title": "Latency p50/p95 (ms)",
      "priority": "required",
      "dataPoints": 6,
      "series": 2
    }
  ]
}
```

### Strategy 2: Increase Detail Level

- `brief`: ~2-3 charts total
- `balanced`: ~4-6 charts total  
- `comprehensive`: ~8-12 charts total

### Strategy 3: Select Chart-Heavy Sections

Sections with most charts:
1. **pricing_costs**: 2 required charts
2. **performance**: 2 charts (1 required, 1 recommended)
3. **sentiment_adoption_signals**: 2 charts (1 required, 1 recommended)
4. **security**: 1 chart (radar)
5. **compliance_data_protection**: 1 chart (radar)
6. **scalability**: 1 chart (line)

### Strategy 4: Token Budget Optimization

**Token Allocation Math:**

For a `balanced` report with 8 sections:
- Total budget: 5000 tokens
- Per section: 625 tokens
- Chart budget per section: 375 tokens (60%)
- Text budget per section: 250 tokens (40%)

**Chart Token Cost:**
- BarChartV2: ~150-200 tokens
- LineChartV2: ~150-200 tokens
- PieChartV2: ~100-150 tokens
- RadarChartV2: ~200-250 tokens

**Optimization Tips:**

1. **Use compact chart data**: Fewer data points = fewer tokens
   ```typescript
   // Inefficient: 50 data points
   labels: ['Jan', 'Feb', 'Mar', ..., 'Dec']
   
   // Efficient: 6 data points
   labels: ['Q1', 'Q2', 'Q3', 'Q4', 'YTD', 'Projected']
   ```

2. **Avoid redundant series**: 
   ```typescript
   // Inefficient: 5 series per chart
   series: [
     { category: 'Product A', values: [...] },
     { category: 'Product B', values: [...] },
     { category: 'Product C', values: [...] },
     { category: 'Product D', values: [...] },
     { category: 'Product E', values: [...] }
   ]
   
   // Efficient: 2-3 series per chart
   series: [
     { category: 'Leader', values: [...] },
     { category: 'Challenger', values: [...] },
     { category: 'Niche', values: [...] }
   ]
   ```

3. **Prefer multiple small charts over one complex chart**:
   - ❌ One chart with 10 series = ~500 tokens
   - ✅ Three charts with 2-3 series each = ~450 tokens total, more readable

### Strategy 5: Context Window Management

**Context Budget (200K tokens for Claude 4):**

Input breakdown:
- System prompt: ~2000 tokens
- Control frame template: ~1000 tokens
- Context items (50 max): ~20,000-40,000 tokens
- Chart requirements: ~500 tokens
- Token budget instructions: ~300 tokens

**Remaining for output: ~156,000 tokens** (plenty of room)

**To maximize charts:**

1. **Reduce context verbosity**: Use concise context items
2. **Remove redundant context**: De-duplicate similar sources
3. **Prioritize chart-relevant context**: Focus on data-heavy sources

## Mapping Sections to Outcomes

### Section-to-Chart Matrix

| Section | Required Charts | Recommended Charts | Min Data Points | Token Cost |
|---------|----------------|-------------------|-----------------|------------|
| identity | 0 | 0 | 0 | 200-300 |
| pricing_costs | 2 | 0 | 3-4 | 600-800 |
| performance | 1 | 1 | 4-6 | 600-800 |
| reliability_recovery | 1 | 0 | 3 | 300-400 |
| security | 0 | 1 | 5 | 400-500 |
| sentiment_adoption_signals | 1 | 1 | 3 | 600-800 |
| scalability | 0 | 1 | 4 | 300-400 |
| compliance_data_protection | 0 | 1 | 6 | 400-500 |

### Outcome Optimization

**For maximum charts** (target: 10+ charts):

```typescript
const optimalSections = [
  'pricing_costs',              // 2 charts
  'performance',                // 2 charts
  'sentiment_adoption_signals', // 2 charts
  'scalability',                // 1 chart
  'security',                   // 1 chart
  'compliance_data_protection', // 1 chart
  'reliability_recovery'        // 1 chart
];
// Total: 10 charts, ~4500 tokens
```

**For balanced report** (target: 6 charts):

```typescript
const balancedSections = [
  'identity',                   // 0 charts (metadata)
  'pricing_costs',              // 2 charts
  'performance',                // 2 charts
  'security',                   // 1 chart
  'sentiment_adoption_signals'  // 1 chart
];
// Total: 6 charts, ~3000 tokens
```

## Testing & Debugging

### Check Chart Requirements

When building a report, check the console logs:

```
📤 [publishDesign] Invoking build function with payload: {
  included_sections: ['pricing_costs', 'performance'],
  theme_mode: 'dark',
  detail_level: 'balanced'
}
```

### Validate Empty Sections

Use the validation utilities:

```typescript
import { calculateSectionScore, hasComponentContent } from '@/lib/report-validation';

const score = calculateSectionScore(section);
console.log({
  hasContent: score.hasContent,
  chartCount: score.chartCount,
  textLength: score.textLength,
  contentScore: score.contentScore
});
```

### Debug Token Usage

In the build function, check token allocation:

```
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
TOKEN BUDGET OPTIMIZATION
━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

Total Output Budget: 5000 tokens (~3750 words)
Sections: 8
Per Section: 625 tokens

ALLOCATION PER SECTION:
- Charts/Visualizations: 375 tokens (60%) ← PRIORITY
- Text/Narrative: 250 tokens (40%)
```

## Best Practices

### DO ✅

- Select sections with high chart-to-text ratios
- Use `comprehensive` detail level for maximum charts
- Provide rich context data (CSV, tables, metrics)
- Request specific chart types in control frame
- Use theme mode consistently (light/dark)
- Filter empty sections automatically

### DON'T ❌

- Request too many sections (>10 for balanced)
- Include sections with no relevant context
- Use verbose text when charts suffice
- Generate charts with <3 data points
- Forget to specify chart priorities
- Leave empty sections visible

## Summary

**To maximize charts in reports:**

1. **Select chart-heavy sections** (pricing, performance, sentiment)
2. **Use comprehensive detail level** (1.5x chart multiplier)
3. **Optimize token budget** (60% for charts, 40% for text)
4. **Provide rich context** (metrics, data tables, statistics)
5. **Let system filter empty sections** (automatic cleanup)

**Expected outcomes:**

- `brief` + 3 sections = 2-3 charts
- `balanced` + 6 sections = 4-6 charts
- `comprehensive` + 8 sections = 8-12 charts

The system will automatically:
- Generate chart requirements based on sections
- Optimize token allocation for maximum charts
- Filter out empty sections
- Show "No content" message only if entire report is empty
