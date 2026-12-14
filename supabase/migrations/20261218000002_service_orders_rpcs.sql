-- ============================================================================
-- MIGRACIÓN: ÓRDENES DE SERVICIO — FUNCIONES
-- Alta y edición, anulación, cobros (con la caja) y anulación de cobros.
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. ALTA Y EDICIÓN
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.upsert_service_order(
  p_company_id UUID,
  p_order_id UUID,
  p_kind TEXT,
  p_order_date DATE,
  p_client_name TEXT,
  p_client_phone TEXT,
  p_address TEXT,
  p_description TEXT,
  p_expedient_number TEXT,
  p_purchase_order TEXT,
  p_total NUMERIC,
  p_due_date DATE,
  p_notes TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_client TEXT := private.clean_text(p_client_name, 120, 'El cliente');
  v_number BIGINT;
  v_current RECORD;
  v_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  IF p_kind IS NULL OR p_kind NOT IN ('atmosferico', 'municipio') THEN
    RAISE EXCEPTION 'Tipo de orden inválido.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, private.service_kind_modules(p_kind), 'operate');

  IF p_order_date IS NULL THEN
    RAISE EXCEPTION 'Indicá la fecha.';
  END IF;
  IF p_order_date > private.company_today(p_company_id) THEN
    RAISE EXCEPTION 'La fecha no puede ser futura.';
  END IF;
  IF p_kind = 'atmosferico' AND v_client IS NULL THEN
    RAISE EXCEPTION 'Indicá el cliente u organismo.';
  END IF;
  PERFORM private.assert_money(p_total, 'el total', false);
  IF p_due_date IS NOT NULL AND p_due_date < p_order_date THEN
    RAISE EXCEPTION 'La fecha estimada de cobro no puede ser anterior a la fecha.';
  END IF;

  IF p_order_id IS NULL THEN
    INSERT INTO public.company_counters (company_id, kind, last_value)
    VALUES (p_company_id, 'service_' || p_kind, 1)
    ON CONFLICT (company_id, kind) DO UPDATE SET last_value = public.company_counters.last_value + 1, updated_at = pg_catalog.now()
    RETURNING last_value INTO v_number;

    INSERT INTO public.service_orders (
      company_id, kind, order_number, order_date, client_name, client_phone, address, description,
      expedient_number, purchase_order, total, due_date, notes, created_by
    ) VALUES (
      p_company_id, p_kind, v_number, p_order_date, v_client,
      private.clean_text(p_client_phone, 40, 'El teléfono'), private.clean_text(p_address, 200, 'La dirección'),
      private.clean_text(p_description, 300, 'La descripción'), private.clean_text(p_expedient_number, 60, 'El expediente'),
      private.clean_text(p_purchase_order, 60, 'La orden de compra'), p_total, p_due_date,
      private.clean_text(p_notes, 500, 'Las observaciones'), auth.uid()
    ) RETURNING id INTO v_id;
    RETURN v_id;
  END IF;

  SELECT o.kind, o.status, o.paid_total INTO v_current
  FROM public.service_orders o WHERE o.id = p_order_id AND o.company_id = p_company_id FOR UPDATE;
  IF NOT FOUND OR v_current.kind <> p_kind THEN
    RAISE EXCEPTION 'Orden no encontrada en esta empresa.';
  END IF;
  IF v_current.status = 'voided' THEN
    RAISE EXCEPTION 'La orden está anulada: no se puede editar.';
  END IF;
  IF p_total < v_current.paid_total THEN
    RAISE EXCEPTION 'El total no puede ser menor a lo ya cobrado ($ %).', v_current.paid_total;
  END IF;

  UPDATE public.service_orders SET
    order_date = p_order_date, client_name = v_client,
    client_phone = private.clean_text(p_client_phone, 40, 'El teléfono'),
    address = private.clean_text(p_address, 200, 'La dirección'),
    description = private.clean_text(p_description, 300, 'La descripción'),
    expedient_number = private.clean_text(p_expedient_number, 60, 'El expediente'),
    purchase_order = private.clean_text(p_purchase_order, 60, 'La orden de compra'),
    total = p_total, due_date = p_due_date, notes = private.clean_text(p_notes, 500, 'Las observaciones'),
    updated_at = pg_catalog.now()
  WHERE id = p_order_id;
  RETURN p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.upsert_service_order(UUID, UUID, TEXT, DATE, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, DATE, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.upsert_service_order(UUID, UUID, TEXT, DATE, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, NUMERIC, DATE, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. ANULAR UNA ORDEN (solo sin cobros vigentes)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.void_service_order(p_company_id UUID, p_order_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reason TEXT := private.clean_text(p_reason, 500, 'El motivo');
  v_order RECORD;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  SELECT o.kind, o.status, o.paid_total INTO v_order
  FROM public.service_orders o WHERE o.id = p_order_id AND o.company_id = p_company_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orden no encontrada en esta empresa.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, private.service_kind_modules(v_order.kind), 'operate');
  IF v_reason IS NULL THEN
    RAISE EXCEPTION 'Indicá el motivo de la anulación.';
  END IF;
  IF v_order.status = 'voided' THEN
    RAISE EXCEPTION 'La orden ya está anulada.';
  END IF;
  IF v_order.paid_total > 0 THEN
    RAISE EXCEPTION 'La orden tiene cobros: anulalos primero.';
  END IF;
  UPDATE public.service_orders
  SET status = 'voided', void_reason = v_reason, voided_by = auth.uid(), voided_at = pg_catalog.now(), updated_at = pg_catalog.now()
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.void_service_order(UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.void_service_order(UUID, UUID, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 3. REGISTRAR UN COBRO
-- Devuelve { payment_id, cash_registered }. El efectivo entra a la caja abierta;
-- sin caja abierta el cobro se guarda igual y cash_registered = false.
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.register_service_payment(
  p_company_id UUID,
  p_order_id UUID,
  p_payment_date DATE,
  p_amount NUMERIC,
  p_payment_method TEXT,
  p_notes TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_order RECORD;
  v_session_id UUID;
  v_movement_id UUID;
  v_payment_id UUID;
  v_label TEXT;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  SELECT o.kind, o.status, o.total, o.paid_total, o.order_number, o.client_name INTO v_order
  FROM public.service_orders o WHERE o.id = p_order_id AND o.company_id = p_company_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Orden no encontrada en esta empresa.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, private.service_kind_modules(v_order.kind), 'operate');
  IF v_order.status = 'voided' THEN
    RAISE EXCEPTION 'La orden está anulada: no admite cobros.';
  END IF;
  IF p_payment_date IS NULL OR p_payment_date > private.company_today(p_company_id) THEN
    RAISE EXCEPTION 'Indicá una fecha de cobro que no sea futura.';
  END IF;
  PERFORM private.assert_money(p_amount, 'el importe', false);
  IF p_amount > v_order.total - v_order.paid_total THEN
    RAISE EXCEPTION 'El cobro supera el saldo pendiente ($ %).', v_order.total - v_order.paid_total;
  END IF;
  IF p_payment_method IS NULL OR p_payment_method NOT IN ('efectivo', 'transferencia', 'debito', 'credito', 'cheque') THEN
    RAISE EXCEPTION 'Elegí la forma de pago.';
  END IF;

  IF p_payment_method = 'efectivo' THEN
    SELECT cs.id INTO v_session_id FROM public.cash_sessions cs WHERE cs.company_id = p_company_id AND cs.status = 'open';
    IF v_session_id IS NOT NULL THEN
      v_label := CASE v_order.kind WHEN 'atmosferico' THEN 'Cobro atmosférico #' ELSE 'Cobro municipio #' END
        || v_order.order_number || COALESCE(' - ' || v_order.client_name, '');
      v_movement_id := (public.register_cash_movement(p_company_id, v_session_id, 'in', p_amount, pg_catalog.left(v_label, 500)) ->> 'movement_id')::UUID;
    END IF;
  END IF;

  INSERT INTO public.service_order_payments (
    company_id, order_id, kind, payment_date, amount, payment_method, cash_movement_id, notes, created_by
  ) VALUES (
    p_company_id, p_order_id, v_order.kind, p_payment_date, p_amount, p_payment_method, v_movement_id,
    private.clean_text(p_notes, 300, 'La nota'), auth.uid()
  ) RETURNING id INTO v_payment_id;

  UPDATE public.service_orders SET paid_total = paid_total + p_amount, updated_at = pg_catalog.now() WHERE id = p_order_id;

  RETURN pg_catalog.jsonb_build_object('payment_id', v_payment_id, 'cash_registered', v_movement_id IS NOT NULL);
END;
$$;

REVOKE ALL ON FUNCTION public.register_service_payment(UUID, UUID, DATE, NUMERIC, TEXT, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.register_service_payment(UUID, UUID, DATE, NUMERIC, TEXT, TEXT) TO authenticated;

-- ----------------------------------------------------------------------------
-- 4. ANULAR UN COBRO (si entró a la caja, sale de la caja abierta)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.void_service_payment(p_company_id UUID, p_payment_id UUID, p_reason TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_reason TEXT := private.clean_text(p_reason, 500, 'El motivo');
  v_pay RECORD;
  v_session_id UUID;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  SELECT p.kind, p.status, p.amount, p.order_id, p.cash_movement_id INTO v_pay
  FROM public.service_order_payments p WHERE p.id = p_payment_id AND p.company_id = p_company_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Cobro no encontrado en esta empresa.';
  END IF;
  PERFORM private.assert_module_access(p_company_id, private.service_kind_modules(v_pay.kind), 'operate');
  IF v_reason IS NULL THEN
    RAISE EXCEPTION 'Indicá el motivo de la anulación.';
  END IF;
  IF v_pay.status = 'voided' THEN
    RAISE EXCEPTION 'El cobro ya está anulado.';
  END IF;

  PERFORM 1 FROM public.service_orders o WHERE o.id = v_pay.order_id AND o.company_id = p_company_id FOR UPDATE;

  IF v_pay.cash_movement_id IS NOT NULL THEN
    SELECT cs.id INTO v_session_id FROM public.cash_sessions cs WHERE cs.company_id = p_company_id AND cs.status = 'open';
    IF v_session_id IS NULL THEN
      RAISE EXCEPTION 'El cobro entró a la caja: abrí una caja para devolver ese efectivo.';
    END IF;
    PERFORM public.register_cash_movement(p_company_id, v_session_id, 'out', v_pay.amount,
      pg_catalog.left('Anulación de cobro: ' || v_reason, 500));
  END IF;

  UPDATE public.service_order_payments
  SET status = 'voided', void_reason = v_reason, voided_by = auth.uid(), voided_at = pg_catalog.now()
  WHERE id = p_payment_id;
  UPDATE public.service_orders SET paid_total = paid_total - v_pay.amount, updated_at = pg_catalog.now()
  WHERE id = v_pay.order_id AND company_id = p_company_id;
END;
$$;

REVOKE ALL ON FUNCTION public.void_service_payment(UUID, UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.void_service_payment(UUID, UUID, TEXT) TO authenticated;
