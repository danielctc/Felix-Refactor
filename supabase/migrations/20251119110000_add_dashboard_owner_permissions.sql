ALTER TABLE public.dashboard
  ADD COLUMN IF NOT EXISTS owner_id uuid REFERENCES auth.users(id) ON DELETE SET NULL;

CREATE INDEX IF NOT EXISTS dashboard_owner_idx ON public.dashboard(owner_id);

-- Allow dashboard owners to view their own canvases even if they are not tied to a tenant
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1
    FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'dashboard'
      AND policyname = 'Owners can view their dashboards'
  ) THEN
    EXECUTE $$CREATE POLICY "Owners can view their dashboards"
      ON public.dashboard
      FOR SELECT
      USING (
        auth.role() = 'authenticated'
        AND owner_id = auth.uid()
      )$$;
  END IF;
END $$;
