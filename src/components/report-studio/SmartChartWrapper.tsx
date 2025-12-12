import { recommendChartType, validateDataForChart } from "@/lib/smartChart";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, Info } from "lucide-react";
import {
  BarChart, Bar, LineChart, Line, PieChart, Pie, RadarChart, Radar,
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, Legend, 
  ResponsiveContainer, PolarGrid, PolarAngleAxis, PolarRadiusAxis, Cell
} from "recharts";

interface DataPoint {
  [key: string]: string | number;
}

interface SmartChartWrapperProps {
  data: DataPoint[];
  title?: string;
  description?: string;
  preferredType?: "bar" | "line" | "pie" | "radar" | "area";
  dataKey?: string;
  valueKeys?: string[];
  showRecommendation?: boolean;
}

// Unified chart colors - classic report palette
const COLORS = [
  "#4285f4", // Blue
  "#34a853", // Green
  "#ea8c00", // Orange
  "#9aa0a6", // Grey
  "#fbbc04", // Yellow
];

export const SmartChartWrapper = ({
  data,
  title,
  description,
  preferredType,
  dataKey = "name",
  valueKeys,
  showRecommendation = false
}: SmartChartWrapperProps) => {
  const recommendation = recommendChartType(data, { preferredType, dataKey, valueKeys });
  const chartType = recommendation.type;
  
  const validation = validateDataForChart(data, chartType);

  if (!validation.valid) {
    return (
      <Alert variant="destructive">
        <AlertCircle className="h-4 w-4" />
        <AlertDescription>{validation.error}</AlertDescription>
      </Alert>
    );
  }

  // Auto-detect value keys if not provided
  const detectedValueKeys = valueKeys || Object.keys(data[0] || {}).filter(
    key => typeof data[0][key] === "number" && key !== dataKey
  );

  const renderChart = () => {
    switch (chartType) {
      case "bar":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <BarChart 
              data={data}
              margin={{ top: 20, right: 20, left: 20, bottom: 60 }}
              barCategoryGap="30%"
              barGap={12}
            >
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={dataKey} />
              <YAxis />
              <Tooltip contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                color: 'hsl(var(--popover-foreground))'
              }} />
              <Legend />
              {detectedValueKeys.map((key, idx) => (
                <Bar key={key} dataKey={key} fill={COLORS[idx % COLORS.length]} stroke="none" />
              ))}
            </BarChart>
          </ResponsiveContainer>
        );

      case "line":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={dataKey} />
              <YAxis />
              <Tooltip contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                color: 'hsl(var(--popover-foreground))'
              }} />
              <Legend />
              {detectedValueKeys.map((key, idx) => (
                <Line
                  key={key} 
                  type="monotone" 
                  dataKey={key} 
                  stroke={COLORS[idx % COLORS.length]}
                  strokeWidth={2}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        );

      case "area":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={data}>
              <CartesianGrid strokeDasharray="3 3" />
              <XAxis dataKey={dataKey} />
              <YAxis />
              <Tooltip contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                color: 'hsl(var(--popover-foreground))'
              }} />
              <Legend />
              {detectedValueKeys.map((key, idx) => (
                <Area
                  key={key}
                  type="monotone" 
                  dataKey={key} 
                  stroke={COLORS[idx % COLORS.length]}
                  fill={COLORS[idx % COLORS.length]}
                  fillOpacity={0.6}
                />
              ))}
            </AreaChart>
          </ResponsiveContainer>
        );

      case "pie":
        const pieValueKey = detectedValueKeys[0];
        return (
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={data}
                dataKey={pieValueKey}
                nameKey={dataKey}
                cx="50%"
                cy="50%"
                outerRadius={100}
                label
              >
                {data.map((_, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} stroke="none" />
                ))}
              </Pie>
              <Tooltip contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                color: 'hsl(var(--popover-foreground))'
              }} />
              <Legend />
            </PieChart>
          </ResponsiveContainer>
        );

      case "radar":
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RadarChart data={data}>
              <PolarGrid />
              <PolarAngleAxis dataKey={dataKey} />
              <PolarRadiusAxis />
              <Tooltip contentStyle={{
                backgroundColor: 'hsl(var(--popover))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '0.5rem',
                color: 'hsl(var(--popover-foreground))'
              }} />
              <Legend />
              {detectedValueKeys.map((key, idx) => (
                <Radar
                  key={key}
                  name={key}
                  dataKey={key}
                  stroke={COLORS[idx % COLORS.length]}
                  fill={COLORS[idx % COLORS.length]}
                  fillOpacity={0.6}
                />
              ))}
            </RadarChart>
          </ResponsiveContainer>
        );

      default:
        return null;
    }
  };

  return (
    <Card>
      <CardHeader>
        {title && (
          <div className="flex items-start justify-between gap-2">
            <div>
              <CardTitle>{title}</CardTitle>
              {description && <CardDescription>{description}</CardDescription>}
            </div>
            {showRecommendation && (
              <Badge variant="outline" className="text-xs">
                Auto: {chartType}
              </Badge>
            )}
          </div>
        )}
        {showRecommendation && (
          <Alert className="mt-2">
            <Info className="h-4 w-4" />
            <AlertDescription className="text-xs">
              {recommendation.reason} (Confidence: {Math.round(recommendation.confidence * 100)}%)
            </AlertDescription>
          </Alert>
        )}
      </CardHeader>
      <CardContent>
        {renderChart()}
      </CardContent>
    </Card>
  );
};
