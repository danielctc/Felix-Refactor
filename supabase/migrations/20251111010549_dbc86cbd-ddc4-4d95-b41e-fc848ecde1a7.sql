-- Component Library Table
CREATE TABLE component_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL UNIQUE,
  component_type TEXT NOT NULL,
  description TEXT,
  schema JSONB NOT NULL,
  preview_data JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Wizard Component Mappings (M:M relationship)
CREATE TABLE wizard_components (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wizard_id UUID REFERENCES custom_wizards(id) ON DELETE CASCADE,
  component_id UUID REFERENCES component_library(id) ON DELETE CASCADE,
  field_mapping JSONB,
  render_condition JSONB,
  display_order INTEGER,
  created_at TIMESTAMPTZ DEFAULT now(),
  UNIQUE(wizard_id, component_id)
);

-- Report Type Wizard Assignment
CREATE TABLE report_type_wizards (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  report_type TEXT NOT NULL,
  technology TEXT,
  practice_area TEXT,
  wizard_id UUID REFERENCES custom_wizards(id) ON DELETE SET NULL,
  is_default BOOLEAN DEFAULT false,
  priority INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Wizard Marketplace
CREATE TABLE wizard_marketplace (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  wizard_id UUID REFERENCES custom_wizards(id) ON DELETE CASCADE,
  author_id UUID REFERENCES auth.users(id),
  downloads INTEGER DEFAULT 0,
  rating NUMERIC(2,1),
  tags TEXT[],
  category TEXT,
  is_featured BOOLEAN DEFAULT false,
  is_verified BOOLEAN DEFAULT false,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- RLS Policies
ALTER TABLE component_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE wizard_components ENABLE ROW LEVEL SECURITY;
ALTER TABLE report_type_wizards ENABLE ROW LEVEL SECURITY;
ALTER TABLE wizard_marketplace ENABLE ROW LEVEL SECURITY;

-- Component Library Policies
CREATE POLICY "Admins can manage component library"
  ON component_library FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view active components"
  ON component_library FOR SELECT
  USING (is_active = true);

-- Wizard Components Policies
CREATE POLICY "Admins can manage wizard components"
  ON wizard_components FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view wizard components"
  ON wizard_components FOR SELECT
  USING (true);

-- Report Type Wizards Policies
CREATE POLICY "Admins can manage report type wizards"
  ON report_type_wizards FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view report type wizards"
  ON report_type_wizards FOR SELECT
  USING (true);

-- Wizard Marketplace Policies
CREATE POLICY "Admins can manage wizard marketplace"
  ON wizard_marketplace FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Everyone can view wizard marketplace"
  ON wizard_marketplace FOR SELECT
  USING (true);

-- Seed Component Library with existing components
INSERT INTO component_library (name, component_type, description, schema, preview_data) VALUES
('GanttChart', 'timeline', 'Interactive Gantt chart for project timelines with phases, sprints, and milestones', 
  '{"properties": {"title": {"type": "string"}, "description": {"type": "string"}, "phases": {"type": "array"}, "sprints": {"type": "array"}, "milestones": {"type": "array"}, "startDate": {"type": "string"}, "endDate": {"type": "string"}}}',
  '{"title": "Project Timeline", "phases": [{"name": "Planning", "start": "2024-01-01", "end": "2024-02-01", "progress": 100}], "sprints": [{"name": "Sprint 1", "start": "2024-01-01", "end": "2024-01-14"}], "milestones": [{"name": "Kickoff", "date": "2024-01-01"}], "startDate": "2024-01-01", "endDate": "2024-06-01"}'),

('InteractiveGanttChart', 'timeline', 'Advanced interactive Gantt chart with zoom, pan, and filtering', 
  '{"properties": {"title": {"type": "string"}, "description": {"type": "string"}, "phases": {"type": "array"}, "sprints": {"type": "array"}, "milestones": {"type": "array"}, "startDate": {"type": "string"}, "endDate": {"type": "string"}}}',
  '{"title": "Advanced Timeline", "phases": [], "sprints": [], "milestones": [], "startDate": "2024-01-01", "endDate": "2024-12-31"}'),

('RadialProgressChart', 'chart', 'Radial progress chart for metrics visualization',
  '{"properties": {"title": {"type": "string"}, "value": {"type": "number"}, "maxValue": {"type": "number"}, "label": {"type": "string"}}}',
  '{"title": "Progress", "value": 75, "maxValue": 100, "label": "Completion"}'),

('ComparisonGrid', 'grid', 'Grid layout for comparing multiple items',
  '{"properties": {"title": {"type": "string"}, "items": {"type": "array"}}}',
  '{"title": "Feature Comparison", "items": [{"name": "Item A", "features": ["Feature 1", "Feature 2"]}]}'),

('SocialSentimentCard', 'card', 'Card displaying social sentiment data',
  '{"properties": {"title": {"type": "string"}, "sentiment": {"type": "string"}, "source": {"type": "string"}, "excerpt": {"type": "string"}}}',
  '{"title": "Community Feedback", "sentiment": "positive", "source": "Reddit", "excerpt": "Great tool!"}'),

('CommunityActivityCard', 'card', 'Card showing community activity metrics',
  '{"properties": {"title": {"type": "string"}, "platform": {"type": "string"}, "stars": {"type": "number"}, "forks": {"type": "number"}}}',
  '{"title": "GitHub Activity", "platform": "github", "stars": 1000, "forks": 200}'),

('AnalystOpinionBlock', 'text', 'Block for analyst opinions and insights',
  '{"properties": {"analyst": {"type": "string"}, "opinion": {"type": "string"}, "source": {"type": "string"}}}',
  '{"analyst": "John Doe", "opinion": "This is a game changer", "source": "Gartner"}'),

('SupportingEvidenceCard', 'card', 'Card displaying supporting evidence with citations',
  '{"properties": {"title": {"type": "string"}, "evidence": {"type": "string"}, "source": {"type": "string"}}}',
  '{"title": "Market Research", "evidence": "95% adoption rate", "source": "Industry Report 2024"}'),

('QuickStatsCard', 'card', 'Quick statistics display card',
  '{"properties": {"title": {"type": "string"}, "stats": {"type": "array"}}}',
  '{"title": "Key Metrics", "stats": [{"label": "Users", "value": "10K"}, {"label": "Growth", "value": "+25%"}]}'),

('AnalyticsSnapshot', 'chart', 'Analytics data snapshot visualization',
  '{"properties": {"title": {"type": "string"}, "metrics": {"type": "array"}}}',
  '{"title": "Performance", "metrics": [{"name": "Metric A", "value": 100}]}');