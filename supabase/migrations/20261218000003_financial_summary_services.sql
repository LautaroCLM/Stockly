-- ============================================================================
-- MIGRACIÓN: RESUMEN FINANCIERO CON COBROS DE ATMOSFÉRICO Y MUNICIPIO
-- Igual a la versión de 20261127000002 (devoluciones) más:
--   * los cobros de service_order_payments del período suman a "Cobrado por medio de pago";
--   * service_collections_total: cobrado de servicios y órdenes en el período;
--   * service_receivable_total: saldo pendiente actual de servicios y órdenes (no depende del período).
-- ============================================================================

CREATE OR REPLACE FUNCTION public.financial_summary(p_company_id uuid, p_from date, p_to date)
 RETURNS jsonb
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_tz TEXT;
  v_start TIMESTAMPTZ;
  v_end TIMESTAMPTZ;
  v_sales_total NUMERIC(14, 2);
  v_sales_count INTEGER;
  v_cancelled_total NUMERIC(14, 2);
  v_cancelled_count INTEGER;
  v_cogs NUMERIC(14, 2);
  v_purchases_total NUMERIC(14, 2);
  v_purchases_count INTEGER;
  v_payments JSONB;
  v_inventory NUMERIC(14, 2);
  v_expenses_total NUMERIC(14, 2);
  v_expenses_count INTEGER;
  v_expenses_by_cat JSONB;
  v_credit_sales NUMERIC(14, 2);
  v_collections NUMERIC(14, 2);
  v_service_collections NUMERIC(14, 2);
  v_service_receivable NUMERIC(14, 2);
  v_receivable NUMERIC(14, 2);
  v_credit_purchases NUMERIC(14, 2);
  v_supplier_payments NUMERIC(14, 2);
  v_payables NUMERIC(14, 2);
  v_returns_total NUMERIC(14, 2);
  v_returns_count INTEGER;
  v_returns_cost NUMERIC(14, 2);
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  PERFORM private.assert_module_access(p_company_id, ARRAY['finanzas'], 'view');

  IF p_from IS NULL OR p_to IS NULL OR p_from > p_to THEN
    RAISE EXCEPTION 'El período indicado no es válido.';
  END IF;
  IF p_to - p_from > 731 THEN
    RAISE EXCEPTION 'El período no puede superar los 2 años.';
  END IF;

  SELECT c.timezone INTO v_tz FROM public.companies c WHERE c.id = p_company_id;
  v_start := p_from::TIMESTAMP AT TIME ZONE v_tz;
  v_end := (p_to + 1)::TIMESTAMP AT TIME ZONE v_tz;

  SELECT
    COALESCE(SUM(s.total_amount) FILTER (WHERE s.status = 'completed'), 0)::NUMERIC(14, 2),
    (COUNT(*) FILTER (WHERE s.status = 'completed'))::INTEGER,
    COALESCE(SUM(s.total_amount) FILTER (WHERE s.status = 'cancelled'), 0)::NUMERIC(14, 2),
    (COUNT(*) FILTER (WHERE s.status = 'cancelled'))::INTEGER
  INTO v_sales_total, v_sales_count, v_cancelled_total, v_cancelled_count
  FROM public.sales s
  WHERE s.company_id = p_company_id
    AND s.created_at >= v_start AND s.created_at < v_end;

  SELECT COALESCE(SUM(mc.total_cost), 0)::NUMERIC(14, 2)
  INTO v_cogs
  FROM public.sales s
  JOIN public.stock_movements sm
    ON sm.company_id = s.company_id AND sm.reference_sale_id = s.id AND sm.reason = 'sale'
  JOIN public.movement_costs mc
    ON mc.company_id = sm.company_id AND mc.movement_id = sm.id
  WHERE s.company_id = p_company_id
    AND s.status = 'completed'
    AND s.created_at >= v_start AND s.created_at < v_end;

  -- Devoluciones parciales del período: restan a las ventas y al costo de lo vendido
  SELECT COALESCE(SUM(sr.refund_amount), 0)::NUMERIC(14, 2), COUNT(*)::INTEGER
  INTO v_returns_total, v_returns_count
  FROM public.sale_returns sr
  WHERE sr.company_id = p_company_id
    AND sr.created_at >= v_start AND sr.created_at < v_end;

  SELECT COALESCE(SUM(mc.total_cost), 0)::NUMERIC(14, 2)
  INTO v_returns_cost
  FROM public.stock_movements sm
  JOIN public.movement_costs mc ON mc.company_id = sm.company_id AND mc.movement_id = sm.id
  WHERE sm.company_id = p_company_id AND sm.reason = 'sale_return'
    AND sm.created_at >= v_start AND sm.created_at < v_end;

  v_sales_total := v_sales_total - v_returns_total;
  v_cogs := v_cogs - v_returns_cost;

  SELECT COALESCE(SUM(p.total_amount), 0)::NUMERIC(14, 2), COUNT(*)::INTEGER
  INTO v_purchases_total, v_purchases_count
  FROM public.purchases p
  WHERE p.company_id = p_company_id
    AND p.status = 'completed'
    AND p.purchase_date BETWEEN p_from AND p_to;

  -- Cobrado por medio: pagos de ventas (sin cuenta corriente, que todavía no se cobró)
  -- más los cobros de cuenta corriente hechos en el período.
  SELECT COALESCE(pg_catalog.jsonb_object_agg(t.method, t.total), '{}'::JSONB)
  INTO v_payments
  FROM (
    SELECT u.method, SUM(u.amount)::NUMERIC(14, 2) AS total
    FROM (
      SELECT pay.value ->> 'method' AS method, (pay.value ->> 'amount')::NUMERIC AS amount
      FROM public.sales s
      CROSS JOIN LATERAL pg_catalog.jsonb_array_elements(s.payments) AS pay(value)
      WHERE s.company_id = p_company_id
        AND s.status = 'completed'
        AND s.created_at >= v_start AND s.created_at < v_end
        AND pay.value ->> 'method' <> 'cuenta_corriente'
      UNION ALL
      SELECT pay.value ->> 'method', (pay.value ->> 'amount')::NUMERIC
      FROM public.customer_payments cp
      CROSS JOIN LATERAL pg_catalog.jsonb_array_elements(cp.payments) AS pay(value)
      WHERE cp.company_id = p_company_id
        AND cp.status = 'active'
        AND cp.created_at >= v_start AND cp.created_at < v_end
      UNION ALL
      -- Cobros de Atmosférico y Municipio (por fecha de cobro)
      SELECT sp.payment_method, sp.amount
      FROM public.service_order_payments sp
      WHERE sp.company_id = p_company_id AND sp.status = 'active'
        AND sp.payment_date BETWEEN p_from AND p_to
    ) u
    GROUP BY u.method
  ) t;

  SELECT COALESCE(SUM((pay.value ->> 'amount')::NUMERIC), 0)::NUMERIC(14, 2)
  INTO v_credit_sales
  FROM public.sales s
  CROSS JOIN LATERAL pg_catalog.jsonb_array_elements(s.payments) AS pay(value)
  WHERE s.company_id = p_company_id
    AND s.status = 'completed'
    AND s.created_at >= v_start AND s.created_at < v_end
    AND pay.value ->> 'method' = 'cuenta_corriente';

  SELECT COALESCE(SUM(cp.amount), 0)::NUMERIC(14, 2)
  INTO v_collections
  FROM public.customer_payments cp
  WHERE cp.company_id = p_company_id AND cp.status = 'active'
    AND cp.created_at >= v_start AND cp.created_at < v_end;

  SELECT COALESCE(SUM(sp.amount), 0)::NUMERIC(14, 2)
  INTO v_service_collections
  FROM public.service_order_payments sp
  WHERE sp.company_id = p_company_id AND sp.status = 'active' AND sp.payment_date BETWEEN p_from AND p_to;

  SELECT COALESCE(SUM(o.total - o.paid_total), 0)::NUMERIC(14, 2)
  INTO v_service_receivable
  FROM public.service_orders o
  WHERE o.company_id = p_company_id AND o.status = 'active';

  SELECT COALESCE(SUM(b.balance) FILTER (WHERE b.balance > 0), 0)::NUMERIC(14, 2)
  INTO v_receivable
  FROM private.customer_balance_rows(p_company_id) b;

  SELECT COALESCE(SUM(p.total_amount), 0)::NUMERIC(14, 2)
  INTO v_credit_purchases
  FROM public.credit_purchases cp
  JOIN public.purchases p ON p.company_id = cp.company_id AND p.id = cp.purchase_id
  WHERE cp.company_id = p_company_id
    AND p.status = 'completed'
    AND p.purchase_date BETWEEN p_from AND p_to;

  SELECT COALESCE(SUM(sp.amount), 0)::NUMERIC(14, 2)
  INTO v_supplier_payments
  FROM public.supplier_payments sp
  WHERE sp.company_id = p_company_id AND sp.status = 'active'
    AND sp.created_at >= v_start AND sp.created_at < v_end;

  SELECT COALESCE(SUM(b.balance) FILTER (WHERE b.balance > 0), 0)::NUMERIC(14, 2)
  INTO v_payables
  FROM private.supplier_balance_rows(p_company_id) b;

  SELECT COALESCE(SUM(pr.current_stock * pc.cost_price), 0)::NUMERIC(14, 2)
  INTO v_inventory
  FROM public.products pr
  JOIN public.product_costs pc
    ON pc.product_id = pr.id AND pc.company_id = pr.company_id
  WHERE pr.company_id = p_company_id AND pr.current_stock > 0;

  SELECT COALESCE(SUM(e.amount), 0)::NUMERIC(14, 2), COUNT(*)::INTEGER
  INTO v_expenses_total, v_expenses_count
  FROM public.expenses e
  WHERE e.company_id = p_company_id AND e.status = 'active'
    AND e.expense_date BETWEEN p_from AND p_to;

  SELECT COALESCE(pg_catalog.jsonb_object_agg(t.category, t.total), '{}'::JSONB)
  INTO v_expenses_by_cat
  FROM (
    SELECT e.category, SUM(e.amount)::NUMERIC(14, 2) AS total
    FROM public.expenses e
    WHERE e.company_id = p_company_id AND e.status = 'active'
      AND e.expense_date BETWEEN p_from AND p_to
    GROUP BY e.category
  ) t;

  -- El efectivo devuelto sale del total cobrado en efectivo
  IF v_returns_total > 0 THEN
    v_payments := v_payments || pg_catalog.jsonb_build_object('efectivo',
      (COALESCE((v_payments ->> 'efectivo')::NUMERIC, 0) - v_returns_total)::NUMERIC(14, 2));
  END IF;

  RETURN pg_catalog.jsonb_build_object(
    'returns_total', v_returns_total,
    'returns_count', v_returns_count,
    'sales_total', v_sales_total,
    'sales_count', v_sales_count,
    'cancelled_total', v_cancelled_total,
    'cancelled_count', v_cancelled_count,
    'cogs_total', v_cogs,
    'purchases_total', v_purchases_total,
    'purchases_count', v_purchases_count,
    'payments_by_method', v_payments,
    'inventory_value', v_inventory,
    'expenses_total', v_expenses_total,
    'expenses_count', v_expenses_count,
    'expenses_by_category', v_expenses_by_cat,
    'credit_sales_total', v_credit_sales,
    'collections_total', v_collections,
    'service_collections_total', v_service_collections,
    'service_receivable_total', v_service_receivable,
    'receivable_total', v_receivable,
    'credit_purchases_total', v_credit_purchases,
    'supplier_payments_total', v_supplier_payments,
    'payables_total', v_payables
  );
END;
$function$;

