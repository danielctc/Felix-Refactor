-- Seed initial report templates for common use cases

-- DevOps Practice Report Template
INSERT INTO public.report_templates (
  name,
  description,
  report_type,
  practice_area,
  is_public,
  is_default,
  is_active,
  template_data
) VALUES (
  'DevOps Maturity Assessment',
  'Comprehensive DevOps practice assessment covering CI/CD, automation, and culture',
  'practice',
  'DevOps',
  true,
  true,
  true,
  '{
    "subject": "DevOps Practice Assessment",
    "focusAreas": ["CI/CD Pipeline", "Infrastructure as Code", "Automation", "Monitoring"],
    "goals": "Assess current DevOps maturity and identify improvement opportunities",
    "targetAudience": "Engineering teams and technical leadership",
    "includePartners": true,
    "additionalContext": "Focus on modern DevOps practices and tooling"
  }'::jsonb
) ON CONFLICT DO NOTHING;

-- Cloud Migration Technology Report
INSERT INTO public.report_templates (
  name,
  description,
  report_type,
  practice_area,
  is_public,
  is_default,
  is_active,
  template_data
) VALUES (
  'Cloud Migration Strategy',
  'Technology assessment for cloud migration planning and execution',
  'technology',
  'Cloud',
  true,
  true,
  true,
  '{
    "subject": "Cloud Migration Assessment",
    "technologyCategory": "Cloud Platform",
    "keyFeatures": ["Scalability", "Cost Optimization", "High Availability", "Security"],
    "useCases": "Enterprise application migration to cloud",
    "targetAudience": "Infrastructure and architecture teams",
    "includePartners": true,
    "additionalContext": "Evaluate AWS, Azure, and GCP capabilities"
  }'::jsonb
) ON CONFLICT DO NOTHING;

-- CI/CD Vendor Comparison
INSERT INTO public.report_templates (
  name,
  description,
  report_type,
  practice_area,
  is_public,
  is_default,
  is_active,
  template_data
) VALUES (
  'CI/CD Platform Comparison',
  'Compare leading CI/CD platforms for enterprise deployment',
  'comparison',
  'CI/CD',
  true,
  false,
  true,
  '{
    "comparisonType": "technology",
    "subjects": ["Jenkins", "GitLab CI", "GitHub Actions"],
    "evaluationCriteria": ["Ease of Use", "Integration Capabilities", "Scalability", "Cost"],
    "targetAudience": "DevOps engineers and platform teams",
    "additionalContext": "Focus on enterprise requirements and team collaboration"
  }'::jsonb
) ON CONFLICT DO NOTHING;

-- Agile Transformation Template
INSERT INTO public.report_templates (
  name,
  description,
  report_type,
  practice_area,
  is_public,
  is_default,
  is_active,
  template_data
) VALUES (
  'Agile Transformation Rollout',
  'Agile transformation planning with phased implementation approach',
  'agile',
  'Agile',
  true,
  true,
  true,
  '{
    "transformationType": "agile_rollout",
    "organizationSize": "enterprise",
    "currentState": "Traditional waterfall methodology",
    "targetState": "Scaled agile across multiple teams",
    "phases": ["Assessment", "Pilot Team", "Scaling", "Optimization"],
    "includePartners": true,
    "additionalContext": "Focus on cultural change and training needs"
  }'::jsonb
) ON CONFLICT DO NOTHING;

-- Kubernetes Vendor Report
INSERT INTO public.report_templates (
  name,
  description,
  report_type,
  practice_area,
  is_public,
  is_default,
  is_active,
  template_data
) VALUES (
  'Kubernetes Platform Evaluation',
  'Comprehensive evaluation of Kubernetes and container orchestration platforms',
  'vendor',
  'Containers',
  true,
  false,
  true,
  '{
    "vendorName": "Kubernetes",
    "productCategory": "Container Orchestration",
    "evaluationCriteria": ["Performance", "Ecosystem", "Support", "Cost"],
    "targetAudience": "Platform engineering and infrastructure teams",
    "includePartners": true,
    "additionalContext": "Compare managed Kubernetes offerings (EKS, AKS, GKE)"
  }'::jsonb
) ON CONFLICT DO NOTHING;

-- Security Practice Assessment
INSERT INTO public.report_templates (
  name,
  description,
  report_type,
  practice_area,
  is_public,
  is_default,
  is_active,
  template_data
) VALUES (
  'DevSecOps Implementation',
  'Security practices integration into DevOps workflows',
  'practice',
  'Security',
  true,
  false,
  true,
  '{
    "subject": "DevSecOps Practice Assessment",
    "focusAreas": ["Security Scanning", "Compliance", "Access Control", "Vulnerability Management"],
    "goals": "Integrate security into CI/CD pipeline and development workflow",
    "targetAudience": "Security teams and DevOps engineers",
    "includePartners": true,
    "additionalContext": "Focus on shift-left security and automation"
  }'::jsonb
) ON CONFLICT DO NOTHING;
