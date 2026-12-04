-- ============================================================================
-- MIGRACIÓN: OPERACIONES DEL PANEL DE PLATAFORMA
-- Proyecto: Stockly (SaaS Multiempresa Pooled)
--
-- Todas son SECURITY DEFINER y empiezan verificando al super-admin, salvo
-- get_my_platform_access(), que cualquier usuario usa para saber si está bloqueado.
-- Las listas devuelven solo datos de administración (empresas, miembros, roles y
-- mensualidad): nunca inventario, ventas ni otros datos de negocio.
-- Cada cambio deja una fila en audit_log con actor_role 'platform_admin'.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. GUARDAS: un usuario suspendido no puede crear empresas ni sumarse a una
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.block_suspended_user_writes()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NOT NULL AND NOT private.current_user_platform_ok() THEN
    RAISE EXCEPTION 'Tu cuenta está temporalmente suspendida.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.block_suspended_user_writes() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_companies_block_suspended ON public.companies;
CREATE TRIGGER tr_companies_block_suspended
  BEFORE INSERT ON public.companies
  FOR EACH ROW EXECUTE FUNCTION private.block_suspended_user_writes();

DROP TRIGGER IF EXISTS tr_company_members_block_suspended ON public.company_members;
CREATE TRIGGER tr_company_members_block_suspended
  BEFORE INSERT ON public.company_members
  FOR EACH ROW EXECUTE FUNCTION private.block_suspended_user_writes();

-- Registro de auditoría de una acción del panel.
CREATE OR REPLACE FUNCTION private.platform_audit(
  p_company_id UUID, p_table TEXT, p_record_id TEXT, p_action TEXT, p_old JSONB, p_new JSONB
)
RETURNS VOID
LANGUAGE sql
SECURITY DEFINER
SET search_path = ''
AS $$
  INSERT INTO public.audit_log (company_id, table_name, record_id, action, old_data, new_data, performed_by, actor_role)
  VALUES (p_company_id, p_table, p_record_id, p_action, p_old, p_new, auth.uid(), 'platform_admin');
$$;

REVOKE ALL ON FUNCTION private.platform_audit(UUID, TEXT, TEXT, TEXT, JSONB, JSONB) FROM PUBLIC, anon, authenticated;

-- ----------------------------------------------------------------------------
-- 2. CONSULTAS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.is_platform_admin();
$$;

-- Estado de plataforma de quien consulta: suspensión propia y empresas bloqueadas.
CREATE OR REPLACE FUNCTION public.get_my_platform_access()
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_uid UUID := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'is_platform_admin', private.is_platform_admin(),
    'user_suspended', NOT private.current_user_platform_ok(),
    'blocked_companies', COALESCE((
      SELECT pg_catalog.jsonb_agg(pg_catalog.jsonb_build_object('id', c.id, 'name', c.name, 'state', b.state) ORDER BY c.name)
      FROM public.company_members cm
      JOIN public.companies c ON c.id = cm.company_id
      CROSS JOIN LATERAL (SELECT private.company_platform_state(c.id) AS state) b
      WHERE cm.user_id = v_uid AND cm.is_active = true AND c.is_active = true AND b.state <> 'active'
    ), '[]'::jsonb)
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_list_companies()
RETURNS TABLE (
  company_id UUID, name TEXT, tax_id TEXT, is_active BOOLEAN, created_at TIMESTAMPTZ,
  owner_email TEXT, member_count INTEGER, suspended_at TIMESTAMPTZ, suspend_reason TEXT,
  billing_mode TEXT, billing_since DATE, grace_days INTEGER, last_paid_period DATE,
  last_paid_on DATE, access_state TEXT, access_until DATE
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM private.assert_platform_admin();
  RETURN QUERY
  SELECT c.id, c.name, c.tax_id, c.is_active, c.created_at, o.email,
    (SELECT count(*)::INTEGER FROM public.company_members m WHERE m.company_id = c.id AND m.is_active),
    s.suspended_at, s.suspend_reason, s.billing_mode, s.billing_since, s.grace_days,
    lp.period, lp.paid_on,
    private.platform_access_state(s.suspended_at, s.billing_mode, s.billing_since, s.grace_days, lp.period, private.platform_today()),
    private.platform_access_until(s.billing_mode, s.billing_since, s.grace_days, lp.period)
  FROM public.companies c
  JOIN public.platform_company_status s ON s.company_id = c.id
  LEFT JOIN public.profiles o ON o.id = c.owner_id
  LEFT JOIN LATERAL (
    SELECT p.period, p.paid_on FROM public.platform_company_payments p
    WHERE p.company_id = c.id ORDER BY p.period DESC LIMIT 1
  ) lp ON true
  ORDER BY c.name;
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_list_members()
RETURNS TABLE (company_id UUID, user_id UUID, role TEXT, is_active BOOLEAN, joined_at TIMESTAMPTZ)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM private.assert_platform_admin();
  RETURN QUERY
  SELECT m.company_id, m.user_id, m.role, m.is_active, m.joined_at
  FROM public.company_members m
  ORDER BY m.company_id, m.role, m.joined_at;
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_list_users()
RETURNS TABLE (
  user_id UUID, email TEXT, full_name TEXT, created_at TIMESTAMPTZ, last_sign_in_at TIMESTAMPTZ,
  suspended_at TIMESTAMPTZ, suspend_reason TEXT, is_platform_admin BOOLEAN
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM private.assert_platform_admin();
  RETURN QUERY
  SELECT p.id, p.email, p.full_name, p.created_at, u.last_sign_in_at,
    us.suspended_at, us.suspend_reason,
    EXISTS (SELECT 1 FROM public.platform_admins a WHERE a.user_id = p.id)
  FROM public.profiles p
  LEFT JOIN auth.users u ON u.id = p.id
  LEFT JOIN public.platform_user_status us ON us.user_id = p.id
  ORDER BY p.email;
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_list_payments(p_company_id UUID)
RETURNS TABLE (id UUID, period DATE, paid_on DATE, amount NUMERIC, notes TEXT, created_at TIMESTAMPTZ)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM private.assert_platform_admin();
  RETURN QUERY
  SELECT p.id, p.period, p.paid_on, p.amount, p.notes, p.created_at
  FROM public.platform_company_payments p
  WHERE p.company_id = p_company_id
  ORDER BY p.period DESC;
END;
$$;

-- ----------------------------------------------------------------------------
-- 3. CAMBIOS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.platform_set_company_suspended(p_company_id UUID, p_suspended BOOLEAN, p_reason TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_old public.platform_company_status;
  v_new public.platform_company_status;
BEGIN
  PERFORM private.assert_platform_admin();
  IF p_suspended IS NULL THEN
    RAISE EXCEPTION 'Indicá si la empresa queda suspendida o activa.';
  END IF;

  SELECT * INTO v_old FROM public.platform_company_status WHERE company_id = p_company_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa no encontrada.';
  END IF;

  UPDATE public.platform_company_status
  SET suspended_at = CASE WHEN p_suspended THEN COALESCE(suspended_at, now()) ELSE NULL END,
      suspend_reason = CASE WHEN p_suspended THEN NULLIF(pg_catalog.btrim(p_reason), '') ELSE NULL END,
      updated_by = auth.uid(), updated_at = now()
  WHERE company_id = p_company_id
  RETURNING * INTO v_new;

  PERFORM private.platform_audit(p_company_id, 'platform_company_status', p_company_id::text, 'UPDATE',
    pg_catalog.to_jsonb(v_old), pg_catalog.to_jsonb(v_new));
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_set_billing(p_company_id UUID, p_billing_mode TEXT, p_grace_days INTEGER)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_old public.platform_company_status;
  v_new public.platform_company_status;
BEGIN
  PERFORM private.assert_platform_admin();
  IF p_billing_mode IS NULL OR p_billing_mode NOT IN ('exempt', 'monthly') THEN
    RAISE EXCEPTION 'Modalidad de mensualidad inválida.';
  END IF;
  IF p_grace_days IS NULL OR p_grace_days NOT BETWEEN 0 AND 60 THEN
    RAISE EXCEPTION 'Los días de gracia deben estar entre 0 y 60.';
  END IF;

  SELECT * INTO v_old FROM public.platform_company_status WHERE company_id = p_company_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa no encontrada.';
  END IF;

  -- Al pasar de exenta a mensual, el plazo sin pagos corre desde hoy.
  UPDATE public.platform_company_status
  SET billing_mode = p_billing_mode,
      billing_since = CASE WHEN v_old.billing_mode = 'exempt' AND p_billing_mode = 'monthly'
                           THEN private.platform_today() ELSE billing_since END,
      grace_days = p_grace_days,
      updated_by = auth.uid(), updated_at = now()
  WHERE company_id = p_company_id
  RETURNING * INTO v_new;

  PERFORM private.platform_audit(p_company_id, 'platform_company_status', p_company_id::text, 'UPDATE',
    pg_catalog.to_jsonb(v_old), pg_catalog.to_jsonb(v_new));
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_record_payment(
  p_company_id UUID, p_period DATE, p_paid_on DATE, p_amount NUMERIC DEFAULT NULL, p_notes TEXT DEFAULT NULL
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.platform_company_payments;
BEGIN
  PERFORM private.assert_platform_admin();
  IF NOT EXISTS (SELECT 1 FROM public.companies WHERE id = p_company_id) THEN
    RAISE EXCEPTION 'Empresa no encontrada.';
  END IF;
  IF p_period IS NULL OR p_paid_on IS NULL THEN
    RAISE EXCEPTION 'Indicá el período y la fecha de pago.';
  END IF;
  IF p_paid_on > private.platform_today() THEN
    RAISE EXCEPTION 'La fecha de pago no puede ser futura.';
  END IF;
  IF p_amount IS NOT NULL AND p_amount < 0 THEN
    RAISE EXCEPTION 'El monto no puede ser negativo.';
  END IF;

  BEGIN
    INSERT INTO public.platform_company_payments (company_id, period, paid_on, amount, notes, created_by)
    VALUES (p_company_id, pg_catalog.date_trunc('month', p_period)::date, p_paid_on, p_amount,
            NULLIF(pg_catalog.btrim(p_notes), ''), auth.uid())
    RETURNING * INTO v_row;
  EXCEPTION WHEN unique_violation THEN
    RAISE EXCEPTION 'Ese período ya está registrado como pagado.';
  END;

  PERFORM private.platform_audit(p_company_id, 'platform_company_payments', v_row.id::text, 'INSERT',
    NULL, pg_catalog.to_jsonb(v_row));
  RETURN v_row.id;
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_delete_payment(p_payment_id UUID)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_row public.platform_company_payments;
BEGIN
  PERFORM private.assert_platform_admin();
  DELETE FROM public.platform_company_payments WHERE id = p_payment_id RETURNING * INTO v_row;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Pago no encontrado.';
  END IF;
  PERFORM private.platform_audit(v_row.company_id, 'platform_company_payments', v_row.id::text, 'DELETE',
    pg_catalog.to_jsonb(v_row), NULL);
END;
$$;

CREATE OR REPLACE FUNCTION public.platform_set_user_suspended(p_user_id UUID, p_suspended BOOLEAN, p_reason TEXT DEFAULT NULL)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_old public.platform_user_status;
  v_new public.platform_user_status;
BEGIN
  PERFORM private.assert_platform_admin();
  IF p_suspended IS NULL THEN
    RAISE EXCEPTION 'Indicá si el usuario queda suspendido o activo.';
  END IF;
  IF NOT EXISTS (SELECT 1 FROM public.profiles WHERE id = p_user_id) THEN
    RAISE EXCEPTION 'Usuario no encontrado.';
  END IF;
  IF p_suspended AND EXISTS (SELECT 1 FROM public.platform_admins WHERE user_id = p_user_id) THEN
    RAISE EXCEPTION 'No se puede suspender a un administrador de la plataforma.';
  END IF;

  SELECT * INTO v_old FROM public.platform_user_status WHERE user_id = p_user_id FOR UPDATE;

  INSERT INTO public.platform_user_status (user_id, suspended_at, suspend_reason, updated_by, updated_at)
  VALUES (p_user_id, CASE WHEN p_suspended THEN now() END,
          CASE WHEN p_suspended THEN NULLIF(pg_catalog.btrim(p_reason), '') END, auth.uid(), now())
  ON CONFLICT (user_id) DO UPDATE
    SET suspended_at = CASE WHEN p_suspended THEN COALESCE(public.platform_user_status.suspended_at, now()) END,
        suspend_reason = EXCLUDED.suspend_reason,
        updated_by = EXCLUDED.updated_by, updated_at = now()
  RETURNING * INTO v_new;

  PERFORM private.platform_audit(NULL, 'platform_user_status', p_user_id::text, 'UPDATE',
    CASE WHEN v_old.user_id IS NULL THEN NULL ELSE pg_catalog.to_jsonb(v_old) END, pg_catalog.to_jsonb(v_new));
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. PERMISOS DE EJECUCIÓN
-- ----------------------------------------------------------------------------
REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.get_my_platform_access() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_list_companies() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_list_members() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_list_users() FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_list_payments(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_set_company_suspended(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_set_billing(UUID, TEXT, INTEGER) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_record_payment(UUID, DATE, DATE, NUMERIC, TEXT) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_delete_payment(UUID) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.platform_set_user_suspended(UUID, BOOLEAN, TEXT) FROM PUBLIC, anon;

GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_my_platform_access() TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_list_companies() TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_list_members() TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_list_users() TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_list_payments(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_set_company_suspended(UUID, BOOLEAN, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_set_billing(UUID, TEXT, INTEGER) TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_record_payment(UUID, DATE, DATE, NUMERIC, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_delete_payment(UUID) TO authenticated;
GRANT EXECUTE ON FUNCTION public.platform_set_user_suspended(UUID, BOOLEAN, TEXT) TO authenticated;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.platform_admins) THEN
    RAISE NOTICE 'Sin super-admin todavía: cuando exista la cuenta, ejecutar '
      'INSERT INTO public.platform_admins (user_id) SELECT id FROM auth.users WHERE lower(email) = ''lautaro@gmail.com'';';
  END IF;
END
$$;
