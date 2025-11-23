export type ChartType = "bar" | "line" | "pie" | "radar" | "area" | "scatter";

interface DataPoint {
  [key: string]: string | number;
}

interface ChartRecommendation {
  type: ChartType;
  confidence: number;
  reason: string;
}

/**
 * Analyzes data structure and recommends the best chart type
 */
export function recommendChartType(
  data: DataPoint[],
  options?: {
    preferredType?: ChartType;
    dataKey?: string;
    valueKeys?: string[];
  }
): ChartRecommendation {
  if (!data || data.length === 0) {
    return {
      type: "bar",
      confidence: 0.5,
      reason: "No data provided, defaulting to bar chart"
    };
  }

  // If user explicitly prefers a type, use it with high confidence
  if (options?.preferredType) {
    return {
      type: options.preferredType,
      confidence: 0.9,
      reason: "User-specified chart type"
    };
  }

  const dataLength = data.length;
  const keys = Object.keys(data[0] || {});
  const numericKeys = keys.filter(key => 
    typeof data[0][key] === "number" && key !== "name" && key !== "category"
  );

  // Detect if data is categorical (for pie charts)
  const isCategorical = dataLength <= 6 && numericKeys.length === 1;
  
  // Detect if data is time-series (for line/area charts)
  const hasDateKey = keys.some(k => 
    k.toLowerCase().includes("date") || 
    k.toLowerCase().includes("time") ||
    k.toLowerCase().includes("month") ||
    k.toLowerCase().includes("year")
  );

  // Detect if data is multi-dimensional (for radar)
  const isMultiDimensional = numericKeys.length >= 4 && dataLength <= 3;

  // Decision tree for chart selection
  
  // Radar chart: Multiple metrics (4+) for few entities (1-3)
  if (isMultiDimensional) {
    return {
      type: "radar",
      confidence: 0.85,
      reason: `Multiple metrics (${numericKeys.length}) across few entities (${dataLength}) - ideal for comparison`
    };
  }

  // Pie chart: Single metric with few categories
  if (isCategorical) {
    return {
      type: "pie",
      confidence: 0.8,
      reason: `Single metric across ${dataLength} categories - shows proportions clearly`
    };
  }

  // Line/Area chart: Time series data
  if (hasDateKey) {
    const type = numericKeys.length > 1 ? "area" : "line";
    return {
      type,
      confidence: 0.9,
      reason: `Time-series data detected - ${type} chart shows trends over time`
    };
  }

  // Area chart: Multiple continuous metrics over categories
  if (numericKeys.length > 2 && dataLength > 5) {
    return {
      type: "area",
      confidence: 0.75,
      reason: `Multiple metrics (${numericKeys.length}) over ${dataLength} points - stacked area shows composition`
    };
  }

  // Bar chart: Default for comparisons
  return {
    type: "bar",
    confidence: 0.7,
    reason: `${dataLength} data points with ${numericKeys.length} metric(s) - bar chart for clear comparison`
  };
}

/**
 * Suggests appropriate colors based on chart type and data
 */
export function suggestChartColors(
  chartType: ChartType,
  dataKeys: string[]
): string[] {
  const colorPalettes = {
    sequential: [
      "hsl(var(--chart-1))",
      "hsl(var(--chart-2))",
      "hsl(var(--chart-3))",
      "hsl(var(--chart-4))",
      "hsl(var(--chart-5))"
    ],
    diverging: [
      "hsl(142 76% 36%)", // green
      "hsl(47 96% 53%)",  // yellow
      "hsl(0 84% 60%)"    // red
    ],
    categorical: [
      "hsl(var(--primary))",
      "hsl(var(--chart-2))",
      "hsl(var(--chart-3))",
      "hsl(var(--chart-4))",
      "hsl(var(--chart-5))"
    ]
  };

  if (chartType === "pie") {
    return colorPalettes.categorical.slice(0, dataKeys.length);
  }

  if (chartType === "radar" || chartType === "line") {
    return colorPalettes.sequential.slice(0, dataKeys.length);
  }

  return colorPalettes.categorical.slice(0, dataKeys.length);
}

/**
 * Validates if data structure is compatible with chart type
 */
export function validateDataForChart(
  data: DataPoint[],
  chartType: ChartType
): { valid: boolean; error?: string } {
  if (!data || data.length === 0) {
    return { valid: false, error: "No data provided" };
  }

  const keys = Object.keys(data[0] || {});
  const numericKeys = keys.filter(key => typeof data[0][key] === "number");

  switch (chartType) {
    case "pie":
      if (data.length > 10) {
        return { 
          valid: false, 
          error: "Pie charts work best with 10 or fewer categories" 
        };
      }
      if (numericKeys.length === 0) {
        return { 
          valid: false, 
          error: "Pie chart requires at least one numeric value" 
        };
      }
      break;

    case "radar":
      if (numericKeys.length < 3) {
        return { 
          valid: false, 
          error: "Radar chart requires at least 3 numeric metrics" 
        };
      }
      break;

    case "line":
    case "area":
      if (data.length < 3) {
        return { 
          valid: false, 
          error: `${chartType} chart requires at least 3 data points` 
        };
      }
      break;
  }

  return { valid: true };
}
