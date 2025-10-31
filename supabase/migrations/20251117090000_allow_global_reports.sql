-- Allow authenticated users to read global reports (tenant_id IS NULL)
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'report'
      AND policyname = 'Reports are viewable by tenant members'
  ) THEN
    EXECUTE $$ALTER POLICY "Reports are viewable by tenant members"
      ON public.report
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND (
            tenant_id IS NULL
            OR EXISTS (
              SELECT 1
              FROM public.current_tenant_ids() AS tenants(tenant_uuid)
              WHERE tenants.tenant_uuid = tenant_id
            )
          )
        )
      )$$;
  ELSIF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'report'
      AND policyname = 'Reports are viewable by authenticated users'
  ) THEN
    EXECUTE $$ALTER POLICY "Reports are viewable by authenticated users"
      ON public.report
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND (
            tenant_id IS NULL
            OR EXISTS (
              SELECT 1
              FROM public.current_tenant_ids() AS tenants(tenant_uuid)
              WHERE tenants.tenant_uuid = tenant_id
            )
          )
        )
      )$$;
  END IF;
END $$;
