# Chart Spacing & Custom Radix-Compatible Charts Plan

## Overview
This document outlines the plan to improve chart readability with better padding/spacing and create custom Radix-compatible chart components that can be filled with API data.

---

## Phase 1: Improve Chart Spacing & Breathing Room

### Problem
Reports currently have charts that feel cramped without adequate padding, making them harder to read and less professional-looking.

### Solution: Enhanced Chart Container Styling

#### Changes to ThesysRenderer.tsx

**1. Chart Container Improvements**
```tsx
// Enhanced chart wrapper with generous padding
<div className="my-8 p-8 bg-card border border-border rounded-xl shadow-sm">
  <ChartContainer config={chartConfig} className="min-h-[300px]">
    {/* Chart content */}
  </ChartContainer>
</div>
```

**Key spacing improvements:**
- Outer margin: `my-8` (32px top/bottom)
- Inner padding: `p-8` (32px all sides)
- Chart minimum height: `min-h-[300px]`
- Border radius: `rounded-xl` for softer appearance
- Subtle shadow for depth

**2. Section Spacing**
```tsx
// Between sections
<div className="mb-16 space-y-8">
  {/* Section content with charts */}
</div>
```

**3. Chart Title & Description Spacing**
```tsx
<div className="mb-6 space-y-2">
  <h3 className="text-xl font-semibold">{chartTitle}</h3>
  <p className="text-sm text-muted-foreground">{chartDescription}</p>
</div>
```

**4. Grid Layout for Multiple Charts**
```tsx
// 2-column grid with proper gaps
<div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-12">
  {/* Charts */}
</div>
```

#### Design System Updates (index.css)

```css
/* Chart-specific spacing tokens */
:root {
  --chart-container-padding: 2rem;
  --chart-section-gap: 4rem;
  --chart-card-gap: 2rem;
  --chart-min-height: 300px;
  --chart-title-margin: 1.5rem;
}
```

---

## Phase 2: Custom Radix-Compatible Charts

### Objective
Create custom chart components that:
- Use Radix UI primitives for accessibility
- Support dynamic data from API calls
- Match the design system
- Are fully responsive
- Support dark/light themes

### Architecture

#### File Structure
```
src/components/charts/
├── index.ts                 # Barrel exports
├── types.ts                 # Shared types
├── ChartBase.tsx           # Base chart wrapper with Radix
├── BarChart.tsx            # Custom bar chart
├── LineChart.tsx           # Custom line chart
├── PieChart.tsx            # Custom pie chart
├── AreaChart.tsx           # Custom area chart
├── RadarChart.tsx          # Custom radar chart
├── ScatterChart.tsx        # Custom scatter chart
└── hooks/
    ├── useChartData.ts     # Hook for API data fetching
    ├── useChartTheme.ts    # Hook for theme colors
    └── useChartAnimation.ts # Hook for animations
```

### Component Design

#### 1. ChartBase Component (Radix-powered wrapper)

```tsx
import * as Tooltip from '@radix-ui/react-tooltip';
import * as Popover from '@radix-ui/react-popover';

interface ChartBaseProps {
  title: string;
  description?: string;
  data: any[];
  config: ChartConfig;
  children: React.ReactNode;
  loading?: boolean;
  error?: string;
  onRefresh?: () => void;
}

export function ChartBase({ 
  title, 
  description, 
  data, 
  loading, 
  error,
  children 
}: ChartBaseProps) {
  return (
    <div className="chart-container p-8 bg-card border rounded-xl shadow-sm">
      {/* Header with Radix Tooltip */}
      <div className="mb-6 flex items-start justify-between">
        <div className="space-y-2">
          <h3 className="text-xl font-semibold">{title}</h3>
          {description && (
            <Tooltip.Provider>
              <Tooltip.Root>
                <Tooltip.Trigger asChild>
                  <p className="text-sm text-muted-foreground cursor-help">
                    {description}
                  </p>
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Content 
                    className="bg-popover text-popover-foreground p-3 rounded-md shadow-lg"
                    sideOffset={5}
                  >
                    {description}
                    <Tooltip.Arrow className="fill-popover" />
                  </Tooltip.Content>
                </Tooltip.Portal>
              </Tooltip.Root>
            </Tooltip.Provider>
          )}
        </div>
        
        {/* Chart actions menu with Radix Dropdown */}
        <ChartActions onRefresh={onRefresh} data={data} />
      </div>

      {/* Chart content area */}
      <div className="min-h-[300px] relative">
        {loading && <ChartSkeleton />}
        {error && <ChartError message={error} />}
        {!loading && !error && children}
      </div>
    </div>
  );
}
```

#### 2. Custom Bar Chart Component

```tsx
import { ChartBase } from './ChartBase';
import { useChartData } from './hooks/useChartData';
import { useChartTheme } from './hooks/useChartTheme';

interface BarChartProps {
  apiEndpoint?: string;
  data?: any[];
  title: string;
  description?: string;
  xAxisKey: string;
  yAxisKey: string;
  config: ChartConfig;
}

export function BarChart({
  apiEndpoint,
  data: staticData,
  title,
  description,
  xAxisKey,
  yAxisKey,
  config
}: BarChartProps) {
  // Fetch data from API if endpoint provided
  const { data: apiData, loading, error, refetch } = useChartData(apiEndpoint);
  const theme = useChartTheme();
  
  const data = staticData || apiData;
  
  // Custom D3 or SVG rendering
  return (
    <ChartBase
      title={title}
      description={description}
      data={data}
      config={config}
      loading={loading}
      error={error}
      onRefresh={refetch}
    >
      <svg className="w-full h-full" viewBox="0 0 800 400">
        {/* Custom SVG bar chart implementation */}
        {data?.map((item, index) => (
          <g key={index}>
            <rect
              x={index * 50}
              y={400 - item[yAxisKey] * 2}
              width={40}
              height={item[yAxisKey] * 2}
              fill={theme.colors[index % theme.colors.length]}
              className="transition-all hover:opacity-80"
            />
            <text
              x={index * 50 + 20}
              y={420}
              textAnchor="middle"
              className="text-xs fill-foreground"
            >
              {item[xAxisKey]}
            </text>
          </g>
        ))}
      </svg>
    </ChartBase>
  );
}
```

#### 3. API Data Hook

```tsx
import { useQuery } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';

export function useChartData(endpoint?: string) {
  const query = useQuery({
    queryKey: ['chart-data', endpoint],
    queryFn: async () => {
      if (!endpoint) return null;
      
      // Support multiple data sources
      if (endpoint.startsWith('/api/')) {
        // External API call
        const response = await fetch(endpoint);
        return response.json();
      } else if (endpoint.startsWith('supabase:')) {
        // Supabase query
        const [, table, select] = endpoint.split(':');
        const { data } = await supabase
          .from(table)
          .select(select || '*');
        return data;
      }
      
      return null;
    },
    enabled: !!endpoint,
    refetchInterval: 60000, // Auto-refresh every minute
  });

  return {
    data: query.data,
    loading: query.isLoading,
    error: query.error?.message,
    refetch: query.refetch,
  };
}
```

#### 4. Theme Integration Hook

```tsx
export function useChartTheme() {
  const { theme } = useTheme();
  
  return {
    colors: [
      'hsl(var(--chart-1))',
      'hsl(var(--chart-2))',
      'hsl(var(--chart-3))',
      'hsl(var(--chart-4))',
      'hsl(var(--chart-5))',
    ],
    gradients: theme === 'dark' 
      ? ['url(#gradient-dark-1)', 'url(#gradient-dark-2)']
      : ['url(#gradient-light-1)', 'url(#gradient-light-2)'],
    fonts: {
      title: 'var(--font-heading)',
      body: 'var(--font-body)',
    },
    sizes: {
      title: 'text-xl',
      axis: 'text-sm',
      legend: 'text-xs',
    }
  };
}
```

### Usage Examples

#### Example 1: Static Data Chart
```tsx
<BarChart
  title="Monthly Revenue"
  description="Revenue breakdown by month"
  data={[
    { month: 'Jan', revenue: 45000 },
    { month: 'Feb', revenue: 52000 },
    { month: 'Mar', revenue: 48000 },
  ]}
  xAxisKey="month"
  yAxisKey="revenue"
  config={chartConfig}
/>
```

#### Example 2: API-Powered Chart
```tsx
<LineChart
  title="User Growth"
  description="Active users over time"
  apiEndpoint="supabase:user_profiles:created_at,count"
  xAxisKey="created_at"
  yAxisKey="count"
  config={chartConfig}
/>
```

#### Example 3: External API Chart
```tsx
<PieChart
  title="Market Share"
  apiEndpoint="/api/analytics/market-share"
  labelKey="vendor"
  valueKey="percentage"
  config={chartConfig}
/>
```

---

## Phase 3: Integration with Report Builder

### Update ThesysRenderer to Support Custom Charts

```tsx
// In ThesysRenderer.tsx
import { 
  BarChart, 
  LineChart, 
  PieChart,
  AreaChart,
  RadarChart 
} from '@/components/charts';

// Map chart types to custom components
const CHART_COMPONENTS = {
  bar: BarChart,
  line: LineChart,
  pie: PieChart,
  area: AreaChart,
  radar: RadarChart,
};

// In render logic
case 'Chart': {
  const ChartComponent = CHART_COMPONENTS[block.chartType] || BarChart;
  return (
    <ChartComponent
      key={block.id}
      title={block.title}
      description={block.description}
      data={block.data}
      apiEndpoint={block.apiEndpoint}
      config={block.config}
      {...block.props}
    />
  );
}
```

### Update Build Edge Function Schema

```typescript
// Support API endpoints in chart blocks
interface ChartBlock {
  type: 'Chart';
  chartType: 'bar' | 'line' | 'pie' | 'area' | 'radar';
  title: string;
  description?: string;
  data?: any[];
  apiEndpoint?: string; // NEW: Support API data source
  xAxisKey: string;
  yAxisKey: string;
  config: ChartConfig;
}
```

---

## Phase 4: Radix UI Integration Details

### Components Used

1. **Tooltip** - For chart data point hovers and explanations
2. **Popover** - For chart legends and detailed info
3. **DropdownMenu** - For chart actions (download, refresh, etc.)
4. **Tabs** - For switching between chart views
5. **Switch** - For toggling chart options
6. **Slider** - For adjusting chart parameters

### Accessibility Features

- Full keyboard navigation
- Screen reader support
- ARIA labels and descriptions
- Focus management
- High contrast mode support

---

## Implementation Checklist

### Phase 1: Spacing (Week 1)
- [ ] Update ThesysRenderer chart container spacing
- [ ] Add design system spacing tokens
- [ ] Test on all report types
- [ ] Verify responsive behavior
- [ ] Dark/light mode testing

### Phase 2: Custom Charts (Week 2-3)
- [ ] Create ChartBase component with Radix
- [ ] Implement BarChart component
- [ ] Implement LineChart component
- [ ] Implement PieChart component
- [ ] Create useChartData hook
- [ ] Create useChartTheme hook
- [ ] Add loading and error states
- [ ] Write unit tests

### Phase 3: API Integration (Week 4)
- [ ] Add API endpoint support
- [ ] Implement Supabase query support
- [ ] Add refresh functionality
- [ ] Add caching layer
- [ ] Test with real data

### Phase 4: Build System Integration (Week 5)
- [ ] Update build edge function schema
- [ ] Update ThesysRenderer integration
- [ ] Add chart type validation
- [ ] Test end-to-end report generation
- [ ] Performance optimization

---

## Benefits

### Better Spacing
✅ More professional appearance
✅ Improved readability
✅ Better visual hierarchy
✅ Reduced cognitive load
✅ More breathing room between elements

### Custom Charts
✅ Full design system integration
✅ Radix UI accessibility
✅ API-powered dynamic data
✅ Better performance
✅ Easier customization
✅ Consistent styling
✅ Better animation support

---

## Technical Considerations

### Performance
- Lazy load chart components
- Memoize chart calculations
- Use virtual scrolling for large datasets
- Implement request debouncing
- Cache API responses

### Security
- Validate API endpoints
- Sanitize chart data
- Rate limit API calls
- Use CORS properly
- Implement auth for protected data

### Browser Support
- Test on Chrome, Firefox, Safari, Edge
- Ensure IE11 fallbacks (if needed)
- Test mobile browsers
- Verify touch interactions

---

## Success Metrics

1. **Visual Quality**: Charts feel more spacious and professional
2. **Loading Speed**: Charts load within 2 seconds
3. **Accessibility**: WCAG 2.1 AA compliance
4. **API Integration**: Successfully fetch and display data from 3+ sources
5. **User Satisfaction**: Positive feedback on readability and design
