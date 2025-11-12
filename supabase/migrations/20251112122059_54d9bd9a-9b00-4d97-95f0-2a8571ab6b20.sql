-- Fix all admin RLS policies to include superadmin role
-- This resolves the design sync reverting issue and all admin panel access issues for superadmins

-- advertisements
DROP POLICY IF EXISTS "Admins can manage advertisements" ON advertisements;
CREATE POLICY "Admins can manage advertisements" ON advertisements
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- app_settings
DROP POLICY IF EXISTS "Admins can manage app settings" ON app_settings;
CREATE POLICY "Admins can manage app settings" ON app_settings
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- bento_layout
DROP POLICY IF EXISTS "Admins can manage bento layout" ON bento_layout;
CREATE POLICY "Admins can manage bento layout" ON bento_layout
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- c1_tools
DROP POLICY IF EXISTS "Admins can manage c1_tools" ON c1_tools;
CREATE POLICY "Admins can manage c1_tools" ON c1_tools
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- chart_requirements
DROP POLICY IF EXISTS "Admins can manage chart requirements" ON chart_requirements;
CREATE POLICY "Admins can manage chart requirements" ON chart_requirements
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- component_library
DROP POLICY IF EXISTS "Admins can manage component library" ON component_library;
CREATE POLICY "Admins can manage component library" ON component_library
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- control_frame_templates
DROP POLICY IF EXISTS "Admins can manage control frame templates" ON control_frame_templates;
CREATE POLICY "Admins can manage control frame templates" ON control_frame_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- custom_wizards
DROP POLICY IF EXISTS "Admins can manage custom wizards" ON custom_wizards;
CREATE POLICY "Admins can manage custom wizards" ON custom_wizards
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- design_tokens (CRITICAL for design sync)
DROP POLICY IF EXISTS "Admins can manage design tokens" ON design_tokens;
CREATE POLICY "Admins can manage design tokens" ON design_tokens
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- featured_content
DROP POLICY IF EXISTS "Admins can manage featured content" ON featured_content;
CREATE POLICY "Admins can manage featured content" ON featured_content
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- layout_templates
DROP POLICY IF EXISTS "Admins can manage layout templates" ON layout_templates;
CREATE POLICY "Admins can manage layout templates" ON layout_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- partner
DROP POLICY IF EXISTS "Admins can manage partner entries" ON partner;
CREATE POLICY "Admins can manage partner entries" ON partner
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- partners
DROP POLICY IF EXISTS "Admins can manage partners" ON partners;
CREATE POLICY "Admins can manage partners" ON partners
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- partner_weights
DROP POLICY IF EXISTS "Admins can manage partner weights" ON partner_weights;
CREATE POLICY "Admins can manage partner weights" ON partner_weights
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- prompt_experiments
DROP POLICY IF EXISTS "Experiments manageable by admins" ON prompt_experiments;
CREATE POLICY "Experiments manageable by admins" ON prompt_experiments
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- quick_start_templates
DROP POLICY IF EXISTS "Admins can manage templates" ON quick_start_templates;
CREATE POLICY "Admins can manage templates" ON quick_start_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- reference_sources
DROP POLICY IF EXISTS "Admins can manage reference sources" ON reference_sources;
CREATE POLICY "Admins can manage reference sources" ON reference_sources
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- report_costs
DROP POLICY IF EXISTS "Admins can manage report costs" ON report_costs;
CREATE POLICY "Admins can manage report costs" ON report_costs
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- report_templates
DROP POLICY IF EXISTS "Admins can manage all templates" ON report_templates;
CREATE POLICY "Admins can manage all templates" ON report_templates
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role))
WITH CHECK (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- report_type_assets
DROP POLICY IF EXISTS "Admins can manage report type assets" ON report_type_assets;
CREATE POLICY "Admins can manage report type assets" ON report_type_assets
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- report_type_wizards
DROP POLICY IF EXISTS "Admins can manage report type wizards" ON report_type_wizards;
CREATE POLICY "Admins can manage report type wizards" ON report_type_wizards
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- report_types
DROP POLICY IF EXISTS "Admins can manage report types" ON report_types;
CREATE POLICY "Admins can manage report types" ON report_types
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- edge_function_errors
DROP POLICY IF EXISTS "Admins can view all edge function errors" ON edge_function_errors;
CREATE POLICY "Admins can view all edge function errors" ON edge_function_errors
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- c1_tool_executions
DROP POLICY IF EXISTS "Admins can view all c1_tool_executions" ON c1_tool_executions;
CREATE POLICY "Admins can view all c1_tool_executions" ON c1_tool_executions
FOR SELECT
USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));