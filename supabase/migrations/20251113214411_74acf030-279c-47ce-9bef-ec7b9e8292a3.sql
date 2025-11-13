-- Fix security warning: Add search_path to set_report_expiry function
CREATE OR REPLACE FUNCTION set_report_expiry()
RETURNS TRIGGER 
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.expires_at = NEW.created_at + INTERVAL '90 days';
  RETURN NEW;
END;
$$;