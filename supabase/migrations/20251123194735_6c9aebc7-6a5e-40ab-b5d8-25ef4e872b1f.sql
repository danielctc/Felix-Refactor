-- Email Templates Table
CREATE TABLE email_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT UNIQUE NOT NULL,
  name TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_text TEXT NOT NULL,
  body_html TEXT,
  variables JSONB DEFAULT '[]'::jsonb,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Email Settings Table
CREATE TABLE email_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  sender_email TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT 'CompareTheCloud',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Email Notification Log
CREATE TABLE email_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  template_key TEXT NOT NULL,
  recipient_email TEXT NOT NULL,
  subject TEXT NOT NULL,
  body_html TEXT,
  status TEXT DEFAULT 'pending',
  error_message TEXT,
  sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Insert default sender
INSERT INTO email_settings (sender_email, sender_name, is_active)
VALUES ('mailing@mailing.comparethecloud.net', 'CompareTheCloud', true);

-- Insert default templates
INSERT INTO email_templates (template_key, name, subject, body_text, body_html, variables) VALUES
('report_completed', 'Report Completed', '{{reportTitle}} - Report Ready', 
'Hi {{userName}},

Your report "{{reportTitle}}" is now ready to view.

View Report: {{reportUrl}}

Best regards,
The CompareTheCloud Team',
'<h1>Report Ready</h1>
<p>Hi {{userName}},</p>
<p>Your report <strong>{{reportTitle}}</strong> is now ready to view.</p>
<p><a href="{{reportUrl}}" style="background: #0066cc; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">View Report</a></p>
<p>Best regards,<br>The CompareTheCloud Team</p>',
'["reportTitle", "userName", "reportUrl"]'::jsonb),

('monitor_update', 'Monitor Update', 'New Update: {{updateTitle}}',
'Hi {{userName}},

New update for your monitor: {{updateTitle}}

{{updateSummary}}

View Details: {{updateUrl}}

Best regards,
The CompareTheCloud Team',
'<h1>New Monitor Update</h1>
<p>Hi {{userName}},</p>
<h2>{{updateTitle}}</h2>
<p>{{updateSummary}}</p>
<p><a href="{{updateUrl}}" style="background: #0066cc; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">View Details</a></p>
<p>Best regards,<br>The CompareTheCloud Team</p>',
'["updateTitle", "userName", "updateSummary", "updateUrl"]'::jsonb),

('enrichment_completed', 'Data Enrichment Complete', 'Enrichment Complete: {{jobName}}',
'Hi {{userName}},

Your data enrichment job "{{jobName}}" is complete.

Records enriched: {{enrichedCount}}

View Results: {{resultsUrl}}

Best regards,
The CompareTheCloud Team',
'<h1>Enrichment Complete</h1>
<p>Hi {{userName}},</p>
<p>Your data enrichment job <strong>{{jobName}}</strong> is complete.</p>
<p>Records enriched: <strong>{{enrichedCount}}</strong></p>
<p><a href="{{resultsUrl}}" style="background: #0066cc; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">View Results</a></p>
<p>Best regards,<br>The CompareTheCloud Team</p>',
'["jobName", "userName", "enrichedCount", "resultsUrl"]'::jsonb),

('prospect_list_completed', 'Prospect List Ready', 'Prospect List Complete: {{listName}}',
'Hi {{userName}},

Your prospect list "{{listName}}" is ready.

Results: {{resultCount}} prospects found

View List: {{listUrl}}

Best regards,
The CompareTheCloud Team',
'<h1>Prospect List Ready</h1>
<p>Hi {{userName}},</p>
<p>Your prospect list <strong>{{listName}}</strong> is ready.</p>
<p>Results: <strong>{{resultCount}} prospects</strong> found</p>
<p><a href="{{listUrl}}" style="background: #0066cc; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">View List</a></p>
<p>Best regards,<br>The CompareTheCloud Team</p>',
'["listName", "userName", "resultCount", "listUrl"]'::jsonb);

-- RLS Policies
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_notifications ENABLE ROW LEVEL SECURITY;

-- Admin can do everything
CREATE POLICY "Admins can manage email templates"
  ON email_templates FOR ALL
  USING (public.is_admin());

CREATE POLICY "Admins can manage email settings"
  ON email_settings FOR ALL
  USING (public.is_admin());

-- Users can view their own sent emails
CREATE POLICY "Users can view their email notifications"
  ON email_notifications FOR SELECT
  USING (auth.uid()::text = recipient_email OR public.is_admin());

-- Triggers
CREATE TRIGGER update_email_templates_updated_at
  BEFORE UPDATE ON email_templates
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_email_settings_updated_at
  BEFORE UPDATE ON email_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();