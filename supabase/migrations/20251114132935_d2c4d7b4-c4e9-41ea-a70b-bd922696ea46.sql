-- Create report_themes table for customizable report styling
CREATE TABLE public.report_themes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL DEFAULT 'oxford-default',
  is_active BOOLEAN DEFAULT true,
  theme_config JSONB NOT NULL DEFAULT '{
    "executiveSummary": {
      "heading": {
        "fontSize": "0.75rem",
        "fontWeight": "600",
        "color": "hsl(var(--primary) / 0.8)",
        "letterSpacing": "0.2em",
        "textTransform": "uppercase"
      },
      "intro": {
        "fontSize": "1rem",
        "lineHeight": "1.75",
        "color": "hsl(var(--foreground) / 0.9)",
        "maxLength": 200
      },
      "container": {
        "padding": "1.5rem",
        "borderRadius": "24px",
        "backgroundColor": "hsl(var(--background) / 0.8)",
        "borderColor": "hsl(var(--border) / 0.4)"
      }
    },
    "reportCanvas": {
      "maxWidth": "72rem",
      "borderRadius": "32px",
      "backgroundColor": "#1a1a1a",
      "padding": {
        "mobile": "1rem 1.5rem",
        "tablet": "2rem 2.5rem",
        "desktop": "2.5rem 3.5rem"
      }
    },
    "reportSection": {
      "borderRadius": "32px",
      "backgroundColor": "hsl(var(--background) / 0.7)",
      "padding": "1.5rem",
      "gap": "1rem",
      "borderColor": "hsl(var(--border) / 0.4)"
    },
    "reportProse": {
      "borderRadius": "32px",
      "backgroundColor": "hsl(var(--background) / 0.7)",
      "padding": "1.5rem",
      "gap": "1rem"
    },
    "typography": {
      "sectionHeading": {
        "fontSize": "1.25rem",
        "fontWeight": "600"
      },
      "bodyText": {
        "fontSize": "1rem",
        "lineHeight": "1.75"
      }
    },
    "spacing": {
      "sectionGap": "3rem"
    }
  }'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now(),
  updated_at TIMESTAMPTZ DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.report_themes ENABLE ROW LEVEL SECURITY;

-- Anyone can view active themes
CREATE POLICY "Anyone can view active themes"
  ON public.report_themes
  FOR SELECT
  USING (is_active = true);

-- Admins can manage themes
CREATE POLICY "Admins can manage themes"
  ON public.report_themes
  FOR ALL
  USING (has_role(auth.uid(), 'admin'::app_role) OR has_role(auth.uid(), 'superadmin'::app_role));

-- Create trigger for updated_at
CREATE TRIGGER update_report_themes_updated_at
  BEFORE UPDATE ON public.report_themes
  FOR EACH ROW
  EXECUTE FUNCTION public.update_updated_at_column();

-- Insert default theme
INSERT INTO public.report_themes (name, is_active) VALUES ('oxford-default', true);