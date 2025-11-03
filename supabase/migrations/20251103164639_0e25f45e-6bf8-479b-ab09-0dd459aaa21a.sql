-- Create update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create report_types table
CREATE TABLE public.report_types (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.report_types ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view active report types"
ON public.report_types
FOR SELECT
USING (is_active = true);

CREATE POLICY "Admins can manage report types"
ON public.report_types
FOR ALL
USING (has_role(auth.uid(), 'admin'::app_role));

-- Insert default report types
INSERT INTO public.report_types (name, description) VALUES
  ('vendor', 'Vendor analysis and comparison reports'),
  ('technology', 'Technology evaluation and assessment reports'),
  ('practice', 'Best practice and methodology reports'),
  ('comparison', 'Direct comparison between multiple options');

-- Create trigger for updated_at
CREATE TRIGGER update_report_types_updated_at
BEFORE UPDATE ON public.report_types
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();