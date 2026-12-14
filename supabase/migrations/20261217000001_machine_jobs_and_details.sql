-- ============================================================================
-- MIGRACIÓN: MÁQUINAS — TRABAJOS, COMBUSTIBLE, MANTENIMIENTO Y RENTABILIDAD
-- Proyecto: Stockly (SaaS Multiempresa Pooled)
--
-- Lleva el módulo Máquinas a la estructura de la app anterior:
--   * machine_jobs: trabajos realizados con cada máquina (horas x precio por hora = total generado).
--     Un trabajo no se borra ni se edita: se anula con motivo.
--   * Combustible y mantenimiento se guardan como GASTOS normales de la máquina (aparecen en Gastos
--     y en Finanzas). machine_expense_details agrega los datos propios: litros, horómetro, tipo.
--   * register_machine_expense usa el permiso de Máquinas (no el de Gastos) para cargarlos.
--   * machine_stats: por máquina, horas, ingresos de trabajos, gastos, litros y resultado.
-- Permisos: ver con el módulo 'maquinas' (view); cargar y anular con 'maquinas' (operate).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. TABLA DE TRABAJOS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.machine_jobs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  machine_id UUID NOT NULL,
  job_date DATE NOT NULL,
  customer_name TEXT CHECK (customer_name IS NULL OR pg_catalog.length(customer_name) <= 120),
  operator_name TEXT CHECK (operator_name IS NULL OR pg_catalog.length(operator_name) <= 120),
  start_time TIME,
  end_time TIME,
  hours NUMERIC(6, 2) NOT NULL CHECK (hours > 0 AND hours <= 24),
  price_per_hour NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (price_per_hour >= 0),
  total NUMERIC(14, 2) GENERATED ALWAYS AS (pg_catalog.round(hours * price_per_hour, 2)) STORED,
  notes TEXT CHECK (notes IS NULL OR pg_catalog.length(notes) <= 500),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
  void_reason TEXT CHECK (void_reason IS NULL OR pg_catalog.length(void_reason) <= 500),
  voided_by UUID REFERENCES auth.users(id),
  voided_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_machine_jobs_machine FOREIGN KEY (company_id, machine_id)
    REFERENCES public.machines(company_id, id) ON DELETE RESTRICT,
  CONSTRAINT chk_machine_jobs_times CHECK ((start_time IS NULL) = (end_time IS NULL)),
  CONSTRAINT chk_machine_jobs_void_state CHECK (
    (status = 'active' AND void_reason IS NULL AND voided_by IS NULL AND voided_at IS NULL)
    OR (status = 'voided' AND void_reason IS NOT NULL AND voided_by IS NOT NULL AND voided_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS machine_jobs_company_date_idx ON public.machine_jobs (company_id, job_date DESC);
CREATE INDEX IF NOT EXISTS machine_jobs_machine_idx ON public.machine_jobs (company_id, machine_id, job_date DESC);

DROP TRIGGER IF EXISTS tr_audit_machine_jobs ON public.machine_jobs;
CREATE TRIGGER tr_audit_machine_jobs
  AFTER INSERT OR UPDATE OR DELETE ON public.machine_jobs
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger('id');

-- Un trabajo solo cambia para anularse; nunca se borra.
CREATE OR REPLACE FUNCTION public.guard_machine_job_mutation()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF TG_OP = 'DELETE' THEN
    RAISE EXCEPTION 'Los trabajos no se pueden borrar: anulalos.';
  END IF;
  IF OLD.status = 'voided' THEN
    RAISE EXCEPTION 'El trabajo ya está anulado.';
  END IF;
  IF NEW.company_id <> OLD.company_id OR NEW.machine_id <> OLD.machine_id OR NEW.job_date <> OLD.job_date
     OR NEW.hours <> OLD.hours OR NEW.price_per_hour <> OLD.price_per_hour
     OR NEW.customer_name IS DISTINCT FROM OLD.customer_name OR NEW.operator_name IS DISTINCT FROM OLD.operator_name
     OR NEW.start_time IS DISTINCT FROM OLD.start_time OR NEW.end_time IS DISTINCT FROM OLD.end_time
     OR NEW.notes IS DISTINCT FROM OLD.notes OR NEW.created_by <> OLD.created_by OR NEW.created_at <> OLD.created_at THEN
    RAISE EXCEPTION 'Un trabajo cargado no se puede modificar: anulalo y cargalo de nuevo.';
  END IF;
  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public.guard_machine_job_mutation() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_machine_jobs_guard ON public.machine_jobs;
CREATE TRIGGER tr_machine_jobs_guard
  BEFORE UPDATE OR DELETE ON public.machine_jobs
  FOR EACH ROW EXECUTE FUNCTION public.guard_machine_job_mutation();

ALTER TABLE public.machine_jobs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_jobs FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "machine_jobs_select_module" ON public.machine_jobs;
CREATE POLICY "machine_jobs_select_module" ON public.machine_jobs FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.my_active_company_ids()) AND private.has_module_level(company_id, ARRAY['maquinas'], 'view'));

REVOKE ALL ON public.machine_jobs FROM PUBLIC, anon;
GRANT SELECT ON public.machine_jobs TO authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.machine_jobs FROM authenticated;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_publication_tables
    WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = 'machine_jobs'
  ) THEN
    ALTER PUBLICATION supabase_realtime ADD TABLE public.machine_jobs;
  END IF;
END
$$;

-- ----------------------------------------------------------------------------
-- 2. DATOS EXTRA DE COMBUSTIBLE Y MANTENIMIENTO (1 a 1 con el gasto)
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.machine_expense_details (
  expense_id UUID PRIMARY KEY REFERENCES public.expenses(id) ON DELETE RESTRICT,
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  liters NUMERIC(10, 2) CHECK (liters IS NULL OR (liters > 0 AND liters <= 100000)),
  hour_meter NUMERIC(10, 1) CHECK (hour_meter IS NULL OR (hour_meter >= 0 AND hour_meter <= 1000000)),
  maintenance_kind TEXT CHECK (maintenance_kind IS NULL OR maintenance_kind IN ('service', 'reparacion', 'repuesto', 'otro')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS machine_expense_details_company_idx ON public.machine_expense_details (company_id);

ALTER TABLE public.machine_expense_details ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.machine_expense_details FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "machine_expense_details_select_module" ON public.machine_expense_details;
CREATE POLICY "machine_expense_details_select_module" ON public.machine_expense_details FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.my_active_company_ids()) AND private.has_module_level(company_id, ARRAY['maquinas'], 'view'));

REVOKE ALL ON public.machine_expense_details FROM PUBLIC, anon;
GRANT SELECT ON public.machine_expense_details TO authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.machine_expense_details FROM authenticated;

-- ----------------------------------------------------------------------------
-- 3. RPC: cargar un trabajo
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_machine_job(
  p_company_id UUID,
  p_machine_id UUID,
  p_job_date DATE,
  p_customer_name TEXT,
  p_operator_name TEXT,
  p_start_time TIME,
  p_end_time TIME,
  p_hours NUMERIC,
  p_price_per_hour NUMERIC,
  p_notes TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_status TEXT;
  v_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, ARRAY['maquinas'], 'operate');

  SELECT m.status INTO v_status FROM public.machines m WHERE m.id = p_machine_id AND m.company_id = p_company_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Elegí una máquina de esta empresa.';
  END IF;
  IF v_status = 'inactive' THEN
    RAISE EXCEPTION 'La máquina está inactiva: reactivala para cargarle trabajos.';
  END IF;
  IF p_job_date IS NULL THEN
    RAISE EXCEPTION 'Indicá la fecha del trabajo.';
  END IF;
  IF p_job_date > (pg_catalog.timezone((SELECT c.timezone FROM public.companies c WHERE c.id = p_company_id), now()))::DATE THEN
    RAISE EXCEPTION 'La fecha del trabajo no puede ser futura.';
  END IF;
  IF (p_start_time IS NULL) <> (p_end_time IS NULL) THEN
    RAISE EXCEPTION 'Indicá la hora de inicio y la de fin, o ninguna de las dos.';
  END IF;
  IF p_hours IS NULL OR p_hours <= 0 THEN
    RAISE EXCEPTION 'Las horas trabajadas deben ser mayores a 0.';
  END IF;
  IF p_hours > 24 THEN
    RAISE EXCEPTION 'Un trabajo no puede superar las 24 horas: cargalo por día.';
  END IF;
  IF p_hours <> pg_catalog.round(p_hours, 2) THEN
    RAISE EXCEPTION 'Las horas admiten como máximo dos decimales.';
  END IF;
  PERFORM private.assert_money(COALESCE(p_price_per_hour, 0), 'el precio por hora', true);

  INSERT INTO public.machine_jobs (
    company_id, machine_id, job_date, customer_name, operator_name, start_time, end_time,
    hours, price_per_hour, notes, created_by
  ) VALUES (
    p_company_id, p_machine_id, p_job_date,
    NULLIF(pg_catalog.btrim(COALESCE(p_customer_name, '')), ''),
    NULLIF(pg_catalog.btrim(COALESCE(p_operator_name, '')), ''),
    p_start_time, p_end_time, p_hours, COALESCE(p_price_per_hour, 0),
    NULLIF(pg_catalog.btrim(COALESCE(p_notes, '')), ''), auth.uid()
  ) RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

REVOKE ALL ON FUNCTION public.create_machine_job(UUID, UUID, DATE, TEXT, TEXT, TIME, TIME, NUMERIC, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_machine_job(UUID, UUID, DATE, TEXT, TEXT, TIME, TIME, NUMERIC, NUMERIC, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. RPC: anular un trabajo
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.void_machine_job(p_company_id UUID, p_job_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reason TEXT := pg_catalog.btrim(COALESCE(p_reason, ''));
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, ARRAY['maquinas'], 'operate');
  IF v_reason = '' THEN
    RAISE EXCEPTION 'Indicá el motivo de la anulación.';
  END IF;
  IF pg_catalog.length(v_reason) > 500 THEN
    RAISE EXCEPTION 'El motivo no puede superar los 500 caracteres.';
  END IF;

  UPDATE public.machine_jobs
  SET status = 'voided', void_reason = v_reason, voided_by = auth.uid(), voided_at = now()
  WHERE id = p_job_id AND company_id = p_company_id AND status = 'active';
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Trabajo no encontrado o ya anulado.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.void_machine_job(UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.void_machine_job(UUID, UUID, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. RPC: cargar combustible o mantenimiento (queda como gasto de la máquina)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_machine_expense(
  p_company_id UUID,
  p_machine_id UUID,
  p_kind TEXT,
  p_expense_date DATE,
  p_description TEXT,
  p_amount NUMERIC,
  p_payment_method TEXT,
  p_pay_from_cash BOOLEAN,
  p_liters NUMERIC,
  p_hour_meter NUMERIC,
  p_maintenance_kind TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_description TEXT := pg_catalog.btrim(COALESCE(p_description, ''));
  v_machine_name TEXT;
  v_machine_status TEXT;
  v_session_id UUID;
  v_movement_id UUID;
  v_expense_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, ARRAY['maquinas'], 'operate');

  IF p_kind IS NULL OR p_kind NOT IN ('combustible', 'mantenimiento') THEN
    RAISE EXCEPTION 'Tipo de carga inválido.';
  END IF;
  SELECT m.name, m.status INTO v_machine_name, v_machine_status
  FROM public.machines m WHERE m.id = p_machine_id AND m.company_id = p_company_id;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Elegí una máquina de esta empresa.';
  END IF;
  IF v_machine_status = 'inactive' THEN
    RAISE EXCEPTION 'La máquina está inactiva: reactivala para cargarle gastos.';
  END IF;
  IF p_expense_date IS NULL THEN
    RAISE EXCEPTION 'Indicá la fecha.';
  END IF;
  IF p_expense_date > (pg_catalog.timezone((SELECT c.timezone FROM public.companies c WHERE c.id = p_company_id), now()))::DATE THEN
    RAISE EXCEPTION 'La fecha no puede ser futura.';
  END IF;
  PERFORM private.assert_money(p_amount, 'el importe', false);
  IF p_payment_method IS NULL OR p_payment_method NOT IN ('efectivo', 'transferencia', 'tarjeta', 'cheque', 'otro') THEN
    RAISE EXCEPTION 'Elegí la forma de pago.';
  END IF;
  IF p_liters IS NOT NULL AND (p_liters <= 0 OR p_liters > 100000 OR p_liters <> pg_catalog.round(p_liters, 2)) THEN
    RAISE EXCEPTION 'Los litros deben ser mayores a 0 y con hasta dos decimales.';
  END IF;
  IF p_kind = 'combustible' AND p_liters IS NULL THEN
    RAISE EXCEPTION 'Indicá los litros cargados.';
  END IF;
  IF p_hour_meter IS NOT NULL AND (p_hour_meter < 0 OR p_hour_meter > 1000000 OR p_hour_meter <> pg_catalog.round(p_hour_meter, 1)) THEN
    RAISE EXCEPTION 'El horómetro no es válido (hasta un decimal).';
  END IF;
  IF p_kind = 'mantenimiento' AND (p_maintenance_kind IS NULL OR p_maintenance_kind NOT IN ('service', 'reparacion', 'repuesto', 'otro')) THEN
    RAISE EXCEPTION 'Elegí el tipo de mantenimiento.';
  END IF;

  IF v_description = '' THEN
    v_description := CASE WHEN p_kind = 'combustible'
      THEN 'Combustible ' || v_machine_name || ' (' || pg_catalog.to_char(p_liters, 'FM999999990.##') || ' l)'
      ELSE 'Mantenimiento ' || v_machine_name END;
  END IF;
  v_description := pg_catalog.left(v_description, 300);

  IF COALESCE(p_pay_from_cash, false) THEN
    IF p_payment_method <> 'efectivo' THEN
      RAISE EXCEPTION 'Solo un pago en efectivo puede salir de la caja.';
    END IF;
    SELECT cs.id INTO v_session_id FROM public.cash_sessions cs
    WHERE cs.company_id = p_company_id AND cs.status = 'open';
    IF v_session_id IS NULL THEN
      RAISE EXCEPTION 'No hay una caja abierta: abrila para pagar desde la caja.';
    END IF;
    v_movement_id := (public.register_cash_movement(
      p_company_id, v_session_id, 'out', p_amount, pg_catalog.left('Gasto: ' || v_description, 500)
    ) ->> 'movement_id')::UUID;
  END IF;

  INSERT INTO public.expenses (
    company_id, expense_date, category, description, amount, payment_method,
    supplier_id, cash_movement_id, machine_id, created_by
  ) VALUES (
    p_company_id, p_expense_date, p_kind, v_description, p_amount, p_payment_method,
    NULL, v_movement_id, p_machine_id, auth.uid()
  ) RETURNING id INTO v_expense_id;

  INSERT INTO public.machine_expense_details (expense_id, company_id, liters, hour_meter, maintenance_kind)
  VALUES (
    v_expense_id, p_company_id, p_liters, p_hour_meter,
    CASE WHEN p_kind = 'mantenimiento' THEN p_maintenance_kind ELSE NULL END
  );

  RETURN v_expense_id;
END;
$$;

REVOKE ALL ON FUNCTION public.register_machine_expense(UUID, UUID, TEXT, DATE, TEXT, NUMERIC, TEXT, BOOLEAN, NUMERIC, NUMERIC, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_machine_expense(UUID, UUID, TEXT, DATE, TEXT, NUMERIC, TEXT, BOOLEAN, NUMERIC, NUMERIC, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 6. RPC: combustible o mantenimiento cargados en un período (sin necesitar permiso de Gastos)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.list_machine_expenses(p_company_id UUID, p_kind TEXT, p_from DATE, p_to DATE)
RETURNS TABLE (
  expense_id UUID,
  machine_id UUID,
  machine_name TEXT,
  expense_date DATE,
  category TEXT,
  description TEXT,
  amount NUMERIC,
  payment_method TEXT,
  liters NUMERIC,
  hour_meter NUMERIC,
  maintenance_kind TEXT,
  created_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, ARRAY['maquinas'], 'view');
  IF p_kind IS NULL OR p_kind NOT IN ('combustible', 'mantenimiento') THEN
    RAISE EXCEPTION 'Tipo de carga inválido.';
  END IF;
  IF p_from IS NULL OR p_to IS NULL OR p_from > p_to OR p_to - p_from > 731 THEN
    RAISE EXCEPTION 'El período indicado no es válido.';
  END IF;

  RETURN QUERY
    SELECT e.id, e.machine_id, m.name, e.expense_date, e.category, e.description, e.amount, e.payment_method,
           d.liters, d.hour_meter, d.maintenance_kind, e.created_at
    FROM public.expenses e
    JOIN public.machines m ON m.company_id = e.company_id AND m.id = e.machine_id
    LEFT JOIN public.machine_expense_details d ON d.expense_id = e.id
    WHERE e.company_id = p_company_id AND e.status = 'active'
      AND e.expense_date BETWEEN p_from AND p_to
      AND CASE WHEN p_kind = 'combustible' THEN e.category = 'combustible'
               ELSE e.category IN ('mantenimiento', 'repuestos') END
    ORDER BY e.expense_date DESC, e.created_at DESC
    LIMIT 500;
END;
$$;

REVOKE ALL ON FUNCTION public.list_machine_expenses(UUID, TEXT, DATE, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.list_machine_expenses(UUID, TEXT, DATE, DATE) TO authenticated;

-- ----------------------------------------------------------------------------
-- 7. RPC: estadísticas y rentabilidad por máquina
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.machine_stats(p_company_id UUID, p_from DATE, p_to DATE)
RETURNS TABLE (
  machine_id UUID,
  machine_name TEXT,
  machine_type TEXT,
  status TEXT,
  jobs_count BIGINT,
  hours_total NUMERIC,
  income_total NUMERIC,
  fuel_total NUMERIC,
  fuel_liters NUMERIC,
  maintenance_total NUMERIC,
  other_total NUMERIC,
  expenses_total NUMERIC
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, ARRAY['maquinas'], 'view');
  IF p_from IS NULL OR p_to IS NULL OR p_from > p_to OR p_to - p_from > 731 THEN
    RAISE EXCEPTION 'El período indicado no es válido.';
  END IF;

  RETURN QUERY
    WITH jobs AS (
      SELECT j.machine_id, COUNT(*)::BIGINT AS cnt, SUM(j.hours) AS hrs, SUM(j.total) AS income
      FROM public.machine_jobs j
      WHERE j.company_id = p_company_id AND j.status = 'active' AND j.job_date BETWEEN p_from AND p_to
      GROUP BY j.machine_id
    ), costs AS (
      SELECT e.machine_id,
             SUM(e.amount) FILTER (WHERE e.category = 'combustible') AS fuel,
             SUM(d.liters) FILTER (WHERE e.category = 'combustible') AS liters,
             SUM(e.amount) FILTER (WHERE e.category IN ('mantenimiento', 'repuestos')) AS maint,
             SUM(e.amount) FILTER (WHERE e.category NOT IN ('combustible', 'mantenimiento', 'repuestos')) AS other,
             SUM(e.amount) AS total
      FROM public.expenses e
      LEFT JOIN public.machine_expense_details d ON d.expense_id = e.id
      WHERE e.company_id = p_company_id AND e.machine_id IS NOT NULL AND e.status = 'active'
        AND e.expense_date BETWEEN p_from AND p_to
      GROUP BY e.machine_id
    )
    SELECT m.id, m.name, m.machine_type, m.status,
           COALESCE(j.cnt, 0)::BIGINT,
           COALESCE(j.hrs, 0)::NUMERIC(12, 2),
           COALESCE(j.income, 0)::NUMERIC(14, 2),
           COALESCE(c.fuel, 0)::NUMERIC(14, 2),
           COALESCE(c.liters, 0)::NUMERIC(12, 2),
           COALESCE(c.maint, 0)::NUMERIC(14, 2),
           COALESCE(c.other, 0)::NUMERIC(14, 2),
           COALESCE(c.total, 0)::NUMERIC(14, 2)
    FROM public.machines m
    LEFT JOIN jobs j ON j.machine_id = m.id
    LEFT JOIN costs c ON c.machine_id = m.id
    WHERE m.company_id = p_company_id
    ORDER BY m.name;
END;
$$;

REVOKE ALL ON FUNCTION public.machine_stats(UUID, DATE, DATE) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.machine_stats(UUID, DATE, DATE) TO authenticated;
