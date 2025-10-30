-- Tighten tenant-aware policies for reporting tables

-- Helper to extract tenant ids from JWT claims
CREATE OR REPLACE FUNCTION public.current_tenant_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
AS $$
  WITH claims AS (
    SELECT auth.jwt() AS jwt
  ), tenant_arrays AS (
    SELECT CASE
      WHEN (jwt ->> 'tenant_id') IS NOT NULL THEN jsonb_build_array(jwt ->> 'tenant_id')
      WHEN (jwt -> 'app_metadata' ->> 'tenant_id') IS NOT NULL THEN jsonb_build_array(jwt -> 'app_metadata' ->> 'tenant_id')
      WHEN (jwt -> 'app_metadata' -> 'tenants') IS NOT NULL THEN
        CASE jsonb_typeof(jwt -> 'app_metadata' -> 'tenants')
          WHEN 'array' THEN jwt -> 'app_metadata' -> 'tenants'
          WHEN 'string' THEN jsonb_build_array(jwt -> 'app_metadata' ->> 'tenants')
          ELSE '[]'::jsonb
        END
      ELSE '[]'::jsonb
    END AS tenant_ids
    FROM claims
  )
  SELECT tenant_values.tenant_id_text::uuid
  FROM tenant_arrays,
       LATERAL jsonb_array_elements_text(tenant_ids) AS tenant_values(tenant_id_text)
  WHERE tenant_values.tenant_id_text ~* '^[0-9a-fA-F-]{8}-[0-9a-fA-F-]{4}-[0-9a-fA-F-]{4}-[0-9a-fA-F-]{4}-[0-9a-fA-F-]{12}$';
$$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'partner'
      AND policyname = 'Partners are viewable by tenant members'
  ) THEN
    EXECUTE $$ALTER POLICY "Partners are viewable by tenant members"
      ON public.partner
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = id
          )
        )
      )$$;
  ELSIF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'partner'
      AND policyname = 'Partners are viewable by authenticated users'
  ) THEN
    EXECUTE $$ALTER POLICY "Partners are viewable by authenticated users"
      ON public.partner
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = id
          )
        )
      )$$;
    EXECUTE $$ALTER POLICY "Partners are viewable by authenticated users"
      ON public.partner
      RENAME TO "Partners are viewable by tenant members"$$;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'prompt'
      AND policyname = 'Prompts are viewable by tenant members'
  ) THEN
    EXECUTE $$ALTER POLICY "Prompts are viewable by tenant members"
      ON public.prompt
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND (
            scope = 'global'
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
      AND tablename = 'prompt'
      AND policyname = 'Prompts are viewable by authenticated users'
  ) THEN
    EXECUTE $$ALTER POLICY "Prompts are viewable by authenticated users"
      ON public.prompt
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND (
            scope = 'global'
            OR EXISTS (
              SELECT 1
              FROM public.current_tenant_ids() AS tenants(tenant_uuid)
              WHERE tenants.tenant_uuid = tenant_id
            )
          )
        )
      )$$;
    EXECUTE $$ALTER POLICY "Prompts are viewable by authenticated users"
      ON public.prompt
      RENAME TO "Prompts are viewable by tenant members"$$;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'dashboard'
      AND policyname = 'Dashboards are viewable by tenant members'
  ) THEN
    EXECUTE $$ALTER POLICY "Dashboards are viewable by tenant members"
      ON public.dashboard
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = tenant_id
          )
        )
      )$$;
  ELSIF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'dashboard'
      AND policyname = 'Dashboards are viewable by authenticated users'
  ) THEN
    EXECUTE $$ALTER POLICY "Dashboards are viewable by authenticated users"
      ON public.dashboard
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = tenant_id
          )
        )
      )$$;
    EXECUTE $$ALTER POLICY "Dashboards are viewable by authenticated users"
      ON public.dashboard
      RENAME TO "Dashboards are viewable by tenant members"$$;
  END IF;
END $$;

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
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = tenant_id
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
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = tenant_id
          )
        )
      )$$;
    EXECUTE $$ALTER POLICY "Reports are viewable by authenticated users"
      ON public.report
      RENAME TO "Reports are viewable by tenant members"$$;
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'analytics_event'
      AND policyname = 'Analytics events are viewable by tenant members'
  ) THEN
    EXECUTE $$ALTER POLICY "Analytics events are viewable by tenant members"
      ON public.analytics_event
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = tenant_id
          )
        )
      )$$;
  ELSIF EXISTS (
    SELECT 1 FROM pg_policies
    WHERE schemaname = 'public'
      AND tablename = 'analytics_event'
      AND policyname = 'Analytics events are viewable by authenticated users'
  ) THEN
    EXECUTE $$ALTER POLICY "Analytics events are viewable by authenticated users"
      ON public.analytics_event
      USING (
        auth.role() = 'service_role'
        OR public.has_role(auth.uid(), 'admin')
        OR (
          auth.role() = 'authenticated'
          AND EXISTS (
            SELECT 1
            FROM public.current_tenant_ids() AS tenants(tenant_uuid)
            WHERE tenants.tenant_uuid = tenant_id
          )
        )
      )$$;
    EXECUTE $$ALTER POLICY "Analytics events are viewable by authenticated users"
      ON public.analytics_event
      RENAME TO "Analytics events are viewable by tenant members"$$;
  END IF;
END $$;
