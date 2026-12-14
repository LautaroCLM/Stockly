-- ============================================================================
-- MIGRACIÓN: ÓRDENES DE SERVICIO (ATMOSFÉRICO Y MUNICIPIO) CON COBROS
-- Proyecto: Stockly (SaaS Multiempresa Pooled)
--
-- Registro propio de trabajos a cobrar, como en la app anterior:
--   * service_orders: un servicio de Atmosférico o una orden del Municipio. Total, fecha estimada de
--     cobro y saldo. kind = 'atmosferico' | 'municipio' (numeración separada para cada uno).
--   * service_order_payments: cobros parciales o totales. El cobro en efectivo entra como ingreso a la
--     caja abierta; si no hay caja abierta se guarda igual y se avisa. Se anulan con motivo.
--   * paid_total se mantiene en la orden dentro de la misma transacción que el cobro.
--   * financial_summary suma estos cobros a "Cobrado por medio de pago" y los informa aparte.
-- Permisos: Atmosférico con el módulo 'maquinas'; Municipio con 'cobros_pagos'.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. NUMERACIÓN Y PERMISO POR TIPO
-- ----------------------------------------------------------------------------
ALTER TABLE public.company_counters DROP CONSTRAINT IF EXISTS company_counters_kind_check;
ALTER TABLE public.company_counters ADD CONSTRAINT company_counters_kind_check
  CHECK (kind = ANY (ARRAY['sale', 'purchase', 'sale_return', 'stock_transfer', 'service_atmosferico', 'service_municipio']));

CREATE OR REPLACE FUNCTION private.service_kind_modules(p_kind TEXT)
RETURNS TEXT[]
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE p_kind WHEN 'atmosferico' THEN ARRAY['maquinas'] WHEN 'municipio' THEN ARRAY['cobros_pagos'] ELSE ARRAY[]::TEXT[] END;
$$;

REVOKE ALL ON FUNCTION private.service_kind_modules(TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.service_kind_modules(TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. TABLAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.service_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  kind TEXT NOT NULL CHECK (kind IN ('atmosferico', 'municipio')),
  order_number BIGINT NOT NULL CHECK (order_number > 0),
  order_date DATE NOT NULL,
  client_name TEXT CHECK (client_name IS NULL OR pg_catalog.length(client_name) <= 120),
  client_phone TEXT CHECK (client_phone IS NULL OR pg_catalog.length(client_phone) <= 40),
  address TEXT CHECK (address IS NULL OR pg_catalog.length(address) <= 200),
  description TEXT CHECK (description IS NULL OR pg_catalog.length(description) <= 300),
  expedient_number TEXT CHECK (expedient_number IS NULL OR pg_catalog.length(expedient_number) <= 60),
  purchase_order TEXT CHECK (purchase_order IS NULL OR pg_catalog.length(purchase_order) <= 60),
  total NUMERIC(14, 2) NOT NULL CHECK (total > 0),
  paid_total NUMERIC(14, 2) NOT NULL DEFAULT 0 CHECK (paid_total >= 0),
  due_date DATE,
  notes TEXT CHECK (notes IS NULL OR pg_catalog.length(notes) <= 500),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
  void_reason TEXT CHECK (void_reason IS NULL OR pg_catalog.length(void_reason) <= 500),
  voided_by UUID REFERENCES auth.users(id),
  voided_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_service_orders_company_id UNIQUE (company_id, id),
  CONSTRAINT uq_service_orders_number UNIQUE (company_id, kind, order_number),
  CONSTRAINT chk_service_orders_paid CHECK (paid_total <= total),
  CONSTRAINT chk_service_orders_void_state CHECK (
    (status = 'active' AND void_reason IS NULL AND voided_by IS NULL AND voided_at IS NULL)
    OR (status = 'voided' AND void_reason IS NOT NULL AND voided_by IS NOT NULL AND voided_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS service_orders_company_kind_idx ON public.service_orders (company_id, kind, order_date DESC);

CREATE TABLE IF NOT EXISTS public.service_order_payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  order_id UUID NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('atmosferico', 'municipio')),
  payment_date DATE NOT NULL,
  amount NUMERIC(14, 2) NOT NULL CHECK (amount > 0),
  payment_method TEXT NOT NULL CHECK (payment_method IN ('efectivo', 'transferencia', 'debito', 'credito', 'cheque')),
  cash_movement_id UUID REFERENCES public.cash_movements(id) ON DELETE RESTRICT,
  notes TEXT CHECK (notes IS NULL OR pg_catalog.length(notes) <= 300),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'voided')),
  void_reason TEXT CHECK (void_reason IS NULL OR pg_catalog.length(void_reason) <= 500),
  voided_by UUID REFERENCES auth.users(id),
  voided_at TIMESTAMPTZ,
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT fk_service_payments_order FOREIGN KEY (company_id, order_id)
    REFERENCES public.service_orders(company_id, id) ON DELETE RESTRICT,
  CONSTRAINT chk_service_payments_cash CHECK (cash_movement_id IS NULL OR payment_method = 'efectivo'),
  CONSTRAINT chk_service_payments_void_state CHECK (
    (status = 'active' AND void_reason IS NULL AND voided_by IS NULL AND voided_at IS NULL)
    OR (status = 'voided' AND void_reason IS NOT NULL AND voided_by IS NOT NULL AND voided_at IS NOT NULL)
  )
);

CREATE INDEX IF NOT EXISTS service_payments_order_idx ON public.service_order_payments (company_id, order_id);
CREATE INDEX IF NOT EXISTS service_payments_date_idx ON public.service_order_payments (company_id, kind, payment_date DESC);

DROP TRIGGER IF EXISTS tr_audit_service_orders ON public.service_orders;
CREATE TRIGGER tr_audit_service_orders
  AFTER INSERT OR UPDATE OR DELETE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger('id');

DROP TRIGGER IF EXISTS tr_audit_service_order_payments ON public.service_order_payments;
CREATE TRIGGER tr_audit_service_order_payments
  AFTER INSERT OR UPDATE OR DELETE ON public.service_order_payments
  FOR EACH ROW EXECUTE FUNCTION public.audit_trigger('id');

CREATE OR REPLACE FUNCTION public.guard_service_delete()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  RAISE EXCEPTION 'No se puede borrar: anulalo con un motivo.';
END;
$$;

REVOKE ALL ON FUNCTION public.guard_service_delete() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS tr_service_orders_no_delete ON public.service_orders;
CREATE TRIGGER tr_service_orders_no_delete BEFORE DELETE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.guard_service_delete();
DROP TRIGGER IF EXISTS tr_service_payments_no_delete ON public.service_order_payments;
CREATE TRIGGER tr_service_payments_no_delete BEFORE DELETE ON public.service_order_payments
  FOR EACH ROW EXECUTE FUNCTION public.guard_service_delete();

ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_orders FORCE ROW LEVEL SECURITY;
ALTER TABLE public.service_order_payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.service_order_payments FORCE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "service_orders_select_module" ON public.service_orders;
CREATE POLICY "service_orders_select_module" ON public.service_orders FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.my_active_company_ids())
    AND private.has_module_level(company_id, private.service_kind_modules(kind), 'view'));

DROP POLICY IF EXISTS "service_order_payments_select_module" ON public.service_order_payments;
CREATE POLICY "service_order_payments_select_module" ON public.service_order_payments FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.my_active_company_ids())
    AND private.has_module_level(company_id, private.service_kind_modules(kind), 'view'));

REVOKE ALL ON public.service_orders, public.service_order_payments FROM PUBLIC, anon;
GRANT SELECT ON public.service_orders, public.service_order_payments TO authenticated;
REVOKE INSERT, UPDATE, DELETE, TRUNCATE ON public.service_orders, public.service_order_payments FROM authenticated;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['service_orders', 'service_order_payments'] LOOP
    IF NOT EXISTS (
      SELECT 1 FROM pg_publication_tables WHERE pubname = 'supabase_realtime' AND schemaname = 'public' AND tablename = t
    ) THEN
      EXECUTE format('ALTER PUBLICATION supabase_realtime ADD TABLE public.%I', t);
    END IF;
  END LOOP;
END
$$;

-- ----------------------------------------------------------------------------
-- 3. AYUDAS INTERNAS
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION private.company_today(p_company_id UUID)
RETURNS DATE
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT (pg_catalog.timezone(c.timezone, pg_catalog.now()))::DATE FROM public.companies c WHERE c.id = p_company_id;
$$;

REVOKE ALL ON FUNCTION private.company_today(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.company_today(UUID) TO authenticated;

CREATE OR REPLACE FUNCTION private.clean_text(p_value TEXT, p_max INTEGER, p_label TEXT)
RETURNS TEXT
LANGUAGE plpgsql
IMMUTABLE
SET search_path = ''
AS $$
DECLARE
  v TEXT := NULLIF(pg_catalog.btrim(COALESCE(p_value, '')), '');
BEGIN
  IF v IS NOT NULL AND pg_catalog.length(v) > p_max THEN
    RAISE EXCEPTION '% admite hasta % caracteres.', p_label, p_max;
  END IF;
  RETURN v;
END;
$$;

REVOKE ALL ON FUNCTION private.clean_text(TEXT, INTEGER, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.clean_text(TEXT, INTEGER, TEXT) TO authenticated;
