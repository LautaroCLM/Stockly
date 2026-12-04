-- ============================================================================
-- MIGRACIÓN: ADMINISTRACIÓN DE LA PLATAFORMA (SUPER-ADMIN)
-- Proyecto: Stockly (SaaS Multiempresa Pooled)
--
-- Un super-admin de plataforma ve todas las empresas y usuarios, suspende o reactiva
-- (baja lógica y reversible) y administra la mensualidad de cada empresa.
--   * El rol super-admin vive en public.platform_admins: sin políticas ni permisos para
--     el cliente; solo se modifica con SQL del dueño de la base (migraciones / consola).
--   * Todas las operaciones pasan por funciones SECURITY DEFINER que verifican al super-admin.
--   * El bloqueo se aplica en la base: las funciones centrales de acceso
--     (my_active_company_ids, my_accessible_company_ids, has_company_role,
--     assert_company_role y module_level) exigen que la empresa esté habilitada por la
--     plataforma y que el usuario no esté suspendido. Todas las políticas RLS y RPC del
--     sistema pasan por ellas.
--   * Regla de acceso de una empresa:
--       - suspendida                       -> bloqueada ('suspended')
--       - exenta                           -> habilitada ('active')
--       - mensual: habilitada hasta el último día del último período pagado + días de
--         gracia (o, sin pagos, hasta la fecha de alta en mensual + días de gracia);
--         después queda bloqueada ('unpaid').
--   * Las empresas existentes y las nuevas arrancan activas y exentas: nada cambia hasta
--     que el super-admin lo decida.
--   * Cada acción del panel queda en audit_log con actor_role 'platform_admin'.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.platform_admins (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.platform_admins IS
  'Super-admins de la plataforma. Sin acceso desde el cliente: se administra solo con SQL del dueño de la base.';

CREATE TABLE IF NOT EXISTS public.platform_company_status (
  company_id UUID PRIMARY KEY REFERENCES public.companies(id) ON DELETE RESTRICT,
  suspended_at TIMESTAMPTZ,
  suspend_reason TEXT,
  billing_mode TEXT NOT NULL DEFAULT 'exempt' CHECK (billing_mode IN ('exempt', 'monthly')),
  billing_since DATE NOT NULL DEFAULT (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date,
  grace_days INTEGER NOT NULL DEFAULT 10 CHECK (grace_days BETWEEN 0 AND 60),
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT chk_platform_suspend_reason CHECK (suspend_reason IS NULL OR char_length(suspend_reason) <= 300)
);

COMMENT ON TABLE public.platform_company_status IS
  'Estado de cada empresa frente a la plataforma: suspensión y modalidad de mensualidad.';

CREATE TABLE IF NOT EXISTS public.platform_company_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  period DATE NOT NULL CHECK (EXTRACT(DAY FROM period) = 1),
  paid_on DATE NOT NULL,
  amount NUMERIC(14, 2) CHECK (amount IS NULL OR amount >= 0),
  notes TEXT CHECK (notes IS NULL OR char_length(notes) <= 300),
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_platform_payment_period UNIQUE (company_id, period)
);

COMMENT ON TABLE public.platform_company_payments IS
  'Mensualidades pagadas por empresa. period es el primer día del mes pagado.';

CREATE TABLE IF NOT EXISTS public.platform_user_status (
  user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  suspended_at TIMESTAMPTZ,
  suspend_reason TEXT CHECK (suspend_reason IS NULL OR char_length(suspend_reason) <= 300),
  updated_by UUID REFERENCES auth.users(id),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

COMMENT ON TABLE public.platform_user_status IS
  'Suspensión de usuarios a nivel plataforma (baja lógica y reversible).';

-- RLS forzado y sin políticas: el cliente no puede leer ni escribir estas tablas.
ALTER TABLE public.platform_admins ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_admins FORCE ROW LEVEL SECURITY;
ALTER TABLE public.platform_company_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_company_status FORCE ROW LEVEL SECURITY;
ALTER TABLE public.platform_company_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_company_payments FORCE ROW LEVEL SECURITY;
ALTER TABLE public.platform_user_status ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.platform_user_status FORCE ROW LEVEL SECURITY;

REVOKE ALL ON public.platform_admins FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.platform_company_status FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.platform_company_payments FROM PUBLIC, anon, authenticated;
REVOKE ALL ON public.platform_user_status FROM PUBLIC, anon, authenticated;

-- Empresas existentes: activas y exentas.
INSERT INTO public.platform_company_status (company_id)
SELECT c.id FROM public.companies c
ON CONFLICT (company_id) DO NOTHING;

-- Empresas nuevas: activas y exentas.
CREATE OR REPLACE FUNCTION private.init_platform_company_status()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  INSERT INTO public.platform_company_status (company_id) VALUES (NEW.id)
  ON CONFLICT (company_id) DO NOTHING;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION private.init_platform_company_status() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_companies_platform_status ON public.companies;
CREATE TRIGGER tr_companies_platform_status
  AFTER INSERT ON public.companies
  FOR EACH ROW EXECUTE FUNCTION private.init_platform_company_status();

-- Super-admin inicial (solo si la cuenta ya existe; si no, ver el aviso al final).
INSERT INTO public.platform_admins (user_id)
SELECT u.id FROM auth.users u WHERE lower(u.email) = 'lautaro@gmail.com'
ON CONFLICT (user_id) DO NOTHING;

-- ----------------------------------------------------------------------------
-- 2. REGLA DE ACCESO (funciones puras, espejadas en src/features/plataforma/access.ts)
-- ----------------------------------------------------------------------------
-- Último día con acceso de una empresa mensual. NULL para exentas.
CREATE OR REPLACE FUNCTION private.platform_access_until(
  p_billing_mode TEXT, p_billing_since DATE, p_grace_days INTEGER, p_last_period DATE
)
RETURNS DATE
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_billing_mode = 'exempt' THEN NULL
    ELSE GREATEST(
      p_billing_since,
      COALESCE((p_last_period + INTERVAL '1 month' - INTERVAL '1 day')::date, p_billing_since)
    ) + p_grace_days
  END;
$$;

CREATE OR REPLACE FUNCTION private.platform_access_state(
  p_suspended_at TIMESTAMPTZ, p_billing_mode TEXT, p_billing_since DATE,
  p_grace_days INTEGER, p_last_period DATE, p_today DATE
)
RETURNS TEXT
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE
    WHEN p_suspended_at IS NOT NULL THEN 'suspended'
    WHEN p_billing_mode = 'exempt' THEN 'active'
    WHEN p_today <= private.platform_access_until(p_billing_mode, p_billing_since, p_grace_days, p_last_period) THEN 'active'
    ELSE 'unpaid'
  END;
$$;

CREATE OR REPLACE FUNCTION private.platform_today()
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date;
$$;

-- Estado actual de una empresa. Sin fila de estado = activa (nunca bloquea por omisión).
CREATE OR REPLACE FUNCTION private.company_platform_state(p_company_id UUID)
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT COALESCE((
    SELECT private.platform_access_state(
      s.suspended_at, s.billing_mode, s.billing_since, s.grace_days,
      (SELECT max(p.period) FROM public.platform_company_payments p WHERE p.company_id = s.company_id),
      private.platform_today()
    )
    FROM public.platform_company_status s
    WHERE s.company_id = p_company_id
  ), 'active');
$$;

CREATE OR REPLACE FUNCTION private.company_platform_ok(p_company_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT private.company_platform_state(p_company_id) = 'active';
$$;

CREATE OR REPLACE FUNCTION private.current_user_platform_ok()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT NOT EXISTS (
    SELECT 1 FROM public.platform_user_status u
    WHERE u.user_id = auth.uid() AND u.suspended_at IS NOT NULL
  );
$$;

CREATE OR REPLACE FUNCTION private.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  SELECT auth.uid() IS NOT NULL
     AND EXISTS (SELECT 1 FROM public.platform_admins a WHERE a.user_id = auth.uid());
$$;

CREATE OR REPLACE FUNCTION private.assert_platform_admin()
RETURNS VOID
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  IF NOT private.is_platform_admin() THEN
    RAISE EXCEPTION 'Operación reservada a la administración de la plataforma.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION private.platform_access_until(TEXT, DATE, INTEGER, DATE) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.platform_access_state(TIMESTAMPTZ, TEXT, DATE, INTEGER, DATE, DATE) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.platform_today() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.company_platform_state(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.company_platform_ok(UUID) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.current_user_platform_ok() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.is_platform_admin() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION private.assert_platform_admin() FROM PUBLIC, anon, authenticated;
