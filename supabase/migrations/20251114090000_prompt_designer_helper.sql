-- Helper to allow prompt designers to upsert prompts without manual hashing/versioning
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

DROP FUNCTION IF EXISTS public.save_prompt(text, text, text, text, uuid, text, boolean);

CREATE OR REPLACE FUNCTION public.save_prompt(
  p_name text,
  p_scope text,
  p_content text,
  p_type text DEFAULT NULL,
  p_tenant_id uuid DEFAULT NULL,
  p_prompt_key text DEFAULT 'universal_report',
  p_is_active boolean DEFAULT true
)
RETURNS public.prompt
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_scope text := lower(p_scope);
  v_hash text;
  v_existing public.prompt;
  v_max_version integer;
  v_new_prompt public.prompt;
  v_tenant uuid := COALESCE(p_tenant_id, '00000000-0000-0000-0000-000000000000'::uuid);
  v_type text := CASE
    WHEN p_type IS NULL OR length(trim(p_type)) = 0 THEN NULL
    ELSE lower(trim(p_type))
  END;
BEGIN
  IF auth.role() <> 'service_role' AND NOT public.has_role(auth.uid(), 'admin') THEN
    RAISE EXCEPTION 'insufficient_privilege' USING MESSAGE = 'Admin role required to save prompts';
  END IF;

  IF v_scope NOT IN ('global', 'tenant', 'type') THEN
    RAISE EXCEPTION 'invalid_scope' USING MESSAGE = format('Scope must be global, tenant, or type (received: %s)', p_scope);
  END IF;

  IF v_scope = 'tenant' AND p_tenant_id IS NULL THEN
    RAISE EXCEPTION 'invalid_tenant' USING MESSAGE = 'Tenant scoped prompts require tenant_id';
  END IF;

  IF v_scope = 'type' AND v_type IS NULL THEN
    RAISE EXCEPTION 'invalid_type' USING MESSAGE = 'Type scoped prompts require a non-empty type';
  END IF;

  IF p_name IS NULL OR length(trim(p_name)) = 0 THEN
    RAISE EXCEPTION 'invalid_name' USING MESSAGE = 'Prompt name must not be empty';
  END IF;

  IF p_content IS NULL OR length(trim(p_content)) = 0 THEN
    RAISE EXCEPTION 'invalid_content' USING MESSAGE = 'Prompt content must not be empty';
  END IF;

  v_hash := encode(digest(p_content, 'sha256'), 'hex');

  SELECT *
    INTO v_existing
  FROM public.prompt
  WHERE prompt_key = p_prompt_key
    AND scope = v_scope
    AND COALESCE(type, '') = COALESCE(v_type, '')
    AND COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid) = v_tenant
  ORDER BY version DESC
  LIMIT 1;

  IF v_existing IS NOT NULL AND v_existing.sha256 = v_hash THEN
    RETURN v_existing;
  END IF;

  SELECT COALESCE(MAX(version), 0)
    INTO v_max_version
  FROM public.prompt
  WHERE prompt_key = p_prompt_key
    AND scope = v_scope
    AND COALESCE(type, '') = COALESCE(v_type, '')
    AND COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid) = v_tenant;

  UPDATE public.prompt
    SET is_active = false
  WHERE prompt_key = p_prompt_key
    AND scope = v_scope
    AND COALESCE(type, '') = COALESCE(v_type, '')
    AND COALESCE(tenant_id, '00000000-0000-0000-0000-000000000000'::uuid) = v_tenant
    AND is_active;

  INSERT INTO public.prompt (
    prompt_key,
    name,
    scope,
    type,
    tenant_id,
    version,
    sha256,
    content,
    is_active
  )
  VALUES (
    p_prompt_key,
    p_name,
    v_scope,
    v_type,
    NULLIF(v_tenant, '00000000-0000-0000-0000-000000000000'::uuid),
    v_max_version + 1,
    v_hash,
    p_content,
    p_is_active
  )
  RETURNING * INTO v_new_prompt;

  RETURN v_new_prompt;
END;
$$;

GRANT EXECUTE ON FUNCTION public.save_prompt(text, text, text, text, uuid, text, boolean) TO authenticated;
GRANT EXECUTE ON FUNCTION public.save_prompt(text, text, text, text, uuid, text, boolean) TO service_role;

COMMENT ON FUNCTION public.save_prompt(text, text, text, text, uuid, text, boolean) IS
  'Upsert helper for prompt designers. Computes hash, bumps version, toggles active flag, and requires admin/service role.';
