-- Create chart_requirements table for configurable chart instructions per report type
CREATE TABLE IF NOT EXISTS public.chart_requirements (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type text NOT NULL,
  requirements text NOT NULL,
  is_active boolean NOT NULL DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chart_requirements ENABLE ROW LEVEL SECURITY;

-- Admins can manage chart requirements
CREATE POLICY "Admins can manage chart requirements"
ON public.chart_requirements
FOR ALL
TO authenticated
USING (has_role(auth.uid(), 'admin'::app_role));

-- Everyone can view active chart requirements
CREATE POLICY "Everyone can view active chart requirements"
ON public.chart_requirements
FOR SELECT
TO authenticated
USING (is_active = true);

-- Add update trigger
CREATE TRIGGER update_chart_requirements_updated_at
BEFORE UPDATE ON public.chart_requirements
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default chart requirements for comparison reports
INSERT INTO public.chart_requirements (report_type, requirements) VALUES
('comparison', 'CRITICAL VISUALIZATION REQUIREMENTS:
For comparison reports, you MUST include data visualizations using these chart components:

**Required Charts for Comparisons:**
- BarChartV2: Modern bar chart for comparing metrics side-by-side with grouped data support
  Example: {component: "BarChartV2", props: {title: "Pricing Comparison", data: [{category: "Basic", aws: 100, azure: 85}, {category: "Premium", aws: 200, azure: 175}], dataKeys: ["aws", "azure"]}}

- PieChartV2: Enhanced pie chart for showing proportions and distributions
  Example: {component: "PieChartV2", props: {title: "Cost Breakdown", data: [{name: "Compute", value: 60}, {name: "Storage", value: 40}]}}

- RadarChartV2: Multi-dimensional comparison chart for capabilities and features
  Example: {component: "RadarChartV2", props: {title: "Feature Comparison", data: [{metric: "Performance", aws: 90, azure: 85}, {metric: "Cost", aws: 75, azure: 80}], dataKeys: ["aws", "azure"]}}

**Data Format:** 
- BarChartV2: Use "category" key for x-axis labels, dataKeys array for series names
- PieChartV2: Use "name" and "value" keys
- RadarChartV2: Use "metric" key for dimensions, dataKeys array for compared items

**Placement:** Include at least 2-3 charts in any comparison report within relevant sections.');