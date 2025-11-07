-- Add chart_config column to report_types table
ALTER TABLE public.report_types
ADD COLUMN chart_config JSONB DEFAULT '{
  "colors": [
    "hsl(var(--chart-1))",
    "hsl(var(--chart-2))",
    "hsl(var(--chart-3))",
    "hsl(var(--chart-4))",
    "hsl(var(--chart-5))",
    "hsl(var(--chart-6))",
    "hsl(var(--chart-7))",
    "hsl(var(--chart-8))",
    "hsl(var(--chart-9))",
    "hsl(var(--chart-10))"
  ],
  "useGradients": false,
  "gradients": []
}'::jsonb;

COMMENT ON COLUMN public.report_types.chart_config IS 'Chart color and gradient configuration for this report type';