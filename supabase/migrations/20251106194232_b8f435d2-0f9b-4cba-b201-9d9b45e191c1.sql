-- Create quick_start_templates table
CREATE TABLE public.quick_start_templates (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  type_label TEXT NOT NULL,
  icon_name TEXT NOT NULL,
  params JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_featured BOOLEAN NOT NULL DEFAULT false,
  featured_order INTEGER,
  coming_soon BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.quick_start_templates ENABLE ROW LEVEL SECURITY;

-- RLS Policies
CREATE POLICY "Everyone can view active templates"
ON public.quick_start_templates
FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can manage templates"
ON public.quick_start_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Add trigger for updated_at
CREATE TRIGGER update_quick_start_templates_updated_at
BEFORE UPDATE ON public.quick_start_templates
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Seed with existing templates from DashboardQuickActions
INSERT INTO public.quick_start_templates (title, description, type_label, icon_name, params, is_featured, featured_order, coming_soon) VALUES
('DevOps Readiness Assessment', 'Evaluate your organization''s DevOps maturity and identify improvement areas', 'Practice • Featured', 'Workflow', '{"reportType":"practice","practiceArea":"devops","reportName":"DevOps Readiness Assessment","organizationSize":"medium"}', true, 1, false),
('Agile Transformation Roadmap', 'Create a comprehensive plan for adopting Agile methodologies across your teams', 'Practice • Featured', 'Users', '{"reportType":"practice-agile","reportName":"Agile Transformation Roadmap"}', true, 2, false),
('Security Compliance Framework', 'Assess current security posture and develop compliance strategy', 'Practice • Featured', 'Shield', '{"reportType":"practice","practiceArea":"security","reportName":"Security Compliance Framework"}', true, 3, true),
('AWS vs Azure vs GCP', 'Detailed comparison of major cloud platforms for enterprise workloads', 'Comparison • Specialized', 'Cloud', '{"reportType":"comparison","comparisonName":"AWS vs Azure vs GCP","entityType":"vendors","entities":["AWS","Azure","GCP"],"focusArea":"enterprise_capabilities"}', true, 4, false),
('ServiceNow Platform Analysis', 'Comprehensive evaluation of ServiceNow capabilities and implementation', 'Vendor • Priority 1', 'Building2', '{"reportType":"vendor","vendorName":"ServiceNow","evaluationDepth":"comprehensive"}', false, null, false),
('Microsoft Dynamics 365 Overview', 'In-depth analysis of Microsoft''s enterprise suite', 'Vendor • Priority 1', 'Building2', '{"reportType":"vendor","vendorName":"Microsoft Dynamics 365","evaluationDepth":"comprehensive"}', false, null, false),
('Salesforce Ecosystem Guide', 'Complete guide to Salesforce platforms and integrations', 'Vendor • Priority 1', 'Building2', '{"reportType":"vendor","vendorName":"Salesforce","evaluationDepth":"comprehensive"}', false, null, false),
('Kubernetes vs Docker Swarm', 'Container orchestration platform comparison', 'Technology • Priority 2', 'Container', '{"reportType":"technology","technologyName":"Kubernetes vs Docker Swarm","technologyType":"Infrastructure"}', false, null, false),
('React vs Vue vs Angular', 'Modern frontend framework comparison and selection guide', 'Technology • Priority 2', 'Code', '{"reportType":"technology","technologyName":"React vs Vue vs Angular","technologyType":"Frontend"}', false, null, false),
('PostgreSQL vs MySQL', 'Database technology comparison for enterprise applications', 'Technology • Priority 2', 'Database', '{"reportType":"technology","technologyName":"PostgreSQL vs MySQL","technologyType":"Database"}', false, null, false),
('CI/CD Pipeline Best Practices', 'Modern continuous integration and deployment strategies', 'Practice • Priority 3', 'GitBranch', '{"reportType":"practice","practiceArea":"devops","reportName":"CI/CD Pipeline Best Practices"}', false, null, false),
('Zero Trust Security Model', 'Implementing modern security architecture', 'Practice • Priority 3', 'ShieldCheck', '{"reportType":"practice","practiceArea":"security","reportName":"Zero Trust Security Model"}', false, null, false),
('Microservices Architecture', 'Guide to designing and implementing microservices', 'Technology • Generic', 'Network', '{"reportType":"technology","technologyName":"Microservices Architecture","technologyType":"Architecture"}', false, null, false),
('API Gateway Solutions', 'Comparison of API management platforms', 'Technology • Generic', 'Webhook', '{"reportType":"technology","technologyName":"API Gateway Solutions","technologyType":"Integration"}', false, null, false);