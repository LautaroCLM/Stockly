-- ============================================================================
-- MIGRACIÓN: BLOQUEO DE PLATAFORMA EN LAS FUNCIONES CENTRALES DE ACCESO
-- Proyecto: Stockly (SaaS Multiempresa Pooled)
--
-- Todas las políticas RLS y RPC del sistema resuelven el acceso con estas funciones
-- (my_colleague_ids y my_managed_member_ids derivan de my_accessible_company_ids, y
-- has_module_level / assert_module_access de module_level y assert_company_role).
-- Se agregan dos condiciones, sin cambiar nada más de su comportamiento:
--   * la empresa está habilitada por la plataforma (no suspendida ni impaga);
--   * el usuario no está suspendido por la plataforma.
-- Una empresa bloqueada no admite lecturas ni operaciones para nadie (tampoco lectura
-- histórica de su administrador). La app solo puede consultar el motivo con
-- public.get_my_platform_access() para mostrar el cartel de bloqueo.
-- ============================================================================

CREATE OR REPLACE FUNCTION private.my_active_company_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT cm.company_id
  FROM public.company_members cm
  JOIN public.companies c ON c.id = cm.company_id
  WHERE cm.user_id = auth.uid()
    AND cm.is_active = true
    AND c.is_active = true
    AND private.current_user_platform_ok()
    AND private.company_platform_ok(cm.company_id);
$$;

CREATE OR REPLACE FUNCTION private.my_accessible_company_ids()
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT cm.company_id
  FROM public.company_members cm
  JOIN public.companies c ON c.id = cm.company_id
  WHERE cm.user_id = auth.uid()
    AND cm.is_active = true
    AND (c.is_active = true OR cm.role = 'master_admin')
    AND private.current_user_platform_ok()
    AND private.company_platform_ok(cm.company_id);
$$;

CREATE OR REPLACE FUNCTION private.has_company_role(
  p_company_id UUID,
  p_role TEXT
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.company_members cm
    JOIN public.companies c ON c.id = cm.company_id
    WHERE cm.company_id = p_company_id
      AND cm.user_id = auth.uid()
      AND cm.is_active = true
      AND c.is_active = true
      AND (p_role IS NULL OR cm.role = p_role)
  )
  AND private.current_user_platform_ok()
  AND private.company_platform_ok(p_company_id);
$$;

CREATE OR REPLACE FUNCTION private.assert_company_role(
  p_company_id UUID,
  p_role TEXT
)
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_company_active BOOLEAN;
  v_member_active BOOLEAN;
  v_member_role TEXT;
  v_platform_state TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Acceso denegado: usuario no autenticado.';
  END IF;

  IF NOT private.current_user_platform_ok() THEN
    RAISE EXCEPTION 'Tu cuenta está temporalmente suspendida.';
  END IF;

  SELECT is_active INTO v_company_active
  FROM public.companies
  WHERE id = p_company_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa con ID % no encontrada.', p_company_id;
  END IF;

  IF NOT v_company_active THEN
    RAISE EXCEPTION 'La empresa se encuentra inactiva. No se admiten operaciones.';
  END IF;

  v_platform_state := private.company_platform_state(p_company_id);
  IF v_platform_state = 'suspended' THEN
    RAISE EXCEPTION 'La empresa está temporalmente suspendida.';
  ELSIF v_platform_state <> 'active' THEN
    RAISE EXCEPTION 'La empresa tiene la mensualidad vencida. El acceso está bloqueado hasta regularizar el pago.';
  END IF;

  SELECT is_active, role INTO v_member_active, v_member_role
  FROM public.company_members
  WHERE company_id = p_company_id AND user_id = auth.uid();

  IF NOT FOUND OR NOT v_member_active THEN
    RAISE EXCEPTION 'El usuario no es un miembro activo de esta empresa.';
  END IF;

  IF p_role IS NOT NULL AND v_member_role != p_role THEN
    RAISE EXCEPTION 'Operación restringida a usuarios con rol % en esta empresa (rol actual: %).', p_role, v_member_role;
  END IF;
END;
$$;

CREATE OR REPLACE FUNCTION private.module_level(p_company_id UUID, p_module TEXT)
RETURNS TEXT
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_role TEXT;
  v_level TEXT;
BEGIN
  SELECT cm.role INTO v_role
  FROM public.company_members cm
  JOIN public.companies c ON c.id = cm.company_id
  WHERE cm.company_id = p_company_id AND cm.user_id = auth.uid() AND cm.is_active = true AND c.is_active = true;

  IF v_role IS NULL OR NOT private.current_user_platform_ok() OR NOT private.company_platform_ok(p_company_id) THEN
    RETURN 'none';
  END IF;
  IF v_role = 'master_admin' THEN
    RETURN 'operate';
  END IF;

  SELECT p.employee_level INTO v_level
  FROM public.company_module_permissions p
  WHERE p.company_id = p_company_id AND p.module = p_module;

  RETURN COALESCE(v_level, private.default_module_level(p_module));
END;
$$;

-- Mismos permisos que tenían antes.
REVOKE ALL ON FUNCTION private.my_active_company_ids() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.my_accessible_company_ids() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.has_company_role(UUID, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION private.assert_company_role(UUID, TEXT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.module_level(UUID, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION private.my_active_company_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION private.my_accessible_company_ids() TO authenticated;
GRANT EXECUTE ON FUNCTION private.has_company_role(UUID, TEXT) TO authenticated;
