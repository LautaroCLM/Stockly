-- ============================================================================
-- SUITE DE PRUEBAS (pgTAP) - ÓRDENES DE SERVICIO (ATMOSFÉRICO Y MUNICIPIO)
-- Módulo: service_orders, service_order_payments, caja y financial_summary
-- Estado: SUITE AISLADA E INDEPENDIENTE (Transacción con ROLLBACK)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(22);
DO $$
DECLARE
  r RECORD;
  v_schema TEXT;
BEGIN
  SELECT n.nspname INTO v_schema
  FROM pg_catalog.pg_extension e
  JOIN pg_catalog.pg_namespace n ON n.oid = e.extnamespace
  WHERE e.extname = 'pgtap';

  IF v_schema IS NOT NULL THEN
    EXECUTE format('GRANT USAGE ON SCHEMA %I TO authenticated;', v_schema);
  END IF;

  FOR r IN
    SELECT n.nspname AS schema_name, p.proname, pg_catalog.pg_get_function_identity_arguments(p.oid) AS args
    FROM pg_catalog.pg_proc p
    JOIN pg_catalog.pg_namespace n ON n.oid = p.pronamespace
    JOIN pg_catalog.pg_depend d ON d.objid = p.oid
    JOIN pg_catalog.pg_extension e ON e.oid = d.refobjid
    WHERE e.extname = 'pgtap'
  LOOP
    EXECUTE format('GRANT EXECUTE ON FUNCTION %I.%I(%s) TO authenticated;', r.schema_name, r.proname, r.args);
  END LOOP;
END;
$$;

INSERT INTO auth.users (id, email) VALUES
  ('aaaa0051-0000-0000-0000-000000000001', 'admin_srv_a@stockly.local'),
  ('aaaa0051-0000-0000-0000-000000000002', 'empleado_srv_a@stockly.local'),
  ('aaaa0051-0000-0000-0000-000000000003', 'admin_srv_b@stockly.local');

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0051-0000-0000-0000-000000000001';
SELECT public.create_company('Empresa Servicios Alpha', NULL) AS comp_a \gset
SELECT public.invite_user_to_company(:'comp_a', 'empleado_srv_a@stockly.local', 'employee') AS tok_emp \gset
SET LOCAL "request.jwt.claim.sub" = 'aaaa0051-0000-0000-0000-000000000002';
SELECT public.accept_company_invitation(:'tok_emp');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0051-0000-0000-0000-000000000003';
SELECT public.create_company('Empresa Servicios Beta', NULL) AS comp_b \gset

-- 1. Alta
SET LOCAL "request.jwt.claim.sub" = 'aaaa0051-0000-0000-0000-000000000001';
SELECT public.upsert_service_order(:'comp_a', NULL, 'atmosferico', CURRENT_DATE - 2, 'Leonardo Fernando', '3795106472',
  '9 de julio y empedrado', 'Desagote', NULL, NULL, 60000, CURRENT_DATE + 5, NULL) AS srv \gset
SELECT is((SELECT order_number FROM public.service_orders WHERE id = :'srv'), 1::BIGINT, 'T-01 el primer servicio es el #1');
SELECT public.upsert_service_order(:'comp_a', NULL, 'municipio', CURRENT_DATE - 1, NULL, NULL, NULL, NULL, 'EXP-123', 'OC-45',
  255000, NULL, NULL) AS ord \gset
SELECT is((SELECT order_number FROM public.service_orders WHERE id = :'ord'), 1::BIGINT, 'T-02 el municipio numera aparte');
SELECT throws_like(format($q$SELECT public.upsert_service_order(%L, NULL, 'atmosferico', CURRENT_DATE, '  ', NULL, NULL, NULL, NULL, NULL, 100, NULL, NULL)$q$, :'comp_a'),
  '%cliente%', 'T-03 atmosférico pide cliente');
SELECT throws_like(format($q$SELECT public.upsert_service_order(%L, NULL, 'atmosferico', CURRENT_DATE, 'X', NULL, NULL, NULL, NULL, NULL, 0, NULL, NULL)$q$, :'comp_a'),
  '%total%', 'T-04 el total debe ser mayor a 0');
SELECT throws_like(format($q$SELECT public.upsert_service_order(%L, NULL, 'atmosferico', CURRENT_DATE, 'X', NULL, NULL, NULL, NULL, NULL, 10, CURRENT_DATE - 3, NULL)$q$, :'comp_a'),
  '%anterior a la fecha%', 'T-05 el cobro estimado no es anterior a la fecha');

-- 2. Cobros sin caja abierta
SELECT public.register_service_payment(:'comp_a', :'srv', CURRENT_DATE, 20000, 'efectivo', NULL) AS pay1 \gset
SELECT is((:'pay1'::JSONB ->> 'cash_registered'), 'false', 'T-06 sin caja abierta el cobro se guarda y avisa');
SELECT is((SELECT paid_total FROM public.service_orders WHERE id = :'srv'), 20000.00::NUMERIC, 'T-07 el cobro suma a lo cobrado');
SELECT throws_like(format($q$SELECT public.register_service_payment(%L, %L, CURRENT_DATE, 40000.01, 'transferencia', NULL)$q$, :'comp_a', :'srv'),
  '%saldo pendiente%', 'T-08 no se cobra más que el saldo');

-- 3. Con caja abierta el efectivo entra a la caja
SELECT (public.open_cash_session(:'comp_a', 0, NULL) ->> 'session_id') AS sess \gset
SELECT public.register_service_payment(:'comp_a', :'srv', CURRENT_DATE, 15000, 'efectivo', 'Seña') AS pay2 \gset
SELECT is((:'pay2'::JSONB ->> 'cash_registered'), 'true', 'T-09 con caja abierta el efectivo entra a la caja');
SELECT is((SELECT m.amount FROM public.cash_movements m JOIN public.service_order_payments p ON p.cash_movement_id = m.id
           WHERE p.id = (:'pay2'::JSONB ->> 'payment_id')::UUID AND m.movement_type = 'in'), 15000.00::NUMERIC, 'T-10 el ingreso de caja tiene el importe');
SELECT public.register_service_payment(:'comp_a', :'srv', CURRENT_DATE, 25000, 'transferencia', NULL) AS pay3 \gset
SELECT is((:'pay3'::JSONB ->> 'cash_registered'), 'false', 'T-11 la transferencia no pasa por la caja');
SELECT is((SELECT total - paid_total FROM public.service_orders WHERE id = :'srv'), 0.00::NUMERIC, 'T-12 el servicio queda saldado');

-- 4. Edición y anulación
SELECT throws_like(format($q$SELECT public.upsert_service_order(%L, %L, 'atmosferico', CURRENT_DATE - 2, 'L', NULL, NULL, NULL, NULL, NULL, 50000, NULL, NULL)$q$, :'comp_a', :'srv'),
  '%menor a lo ya cobrado%', 'T-13 el total no baja de lo cobrado');
SELECT throws_like(format($q$SELECT public.void_service_order(%L, %L, 'error')$q$, :'comp_a', :'srv'),
  '%anulalos primero%', 'T-14 no se anula una orden con cobros');
SELECT public.void_service_payment(:'comp_a', (:'pay2'::JSONB ->> 'payment_id')::UUID, 'Mal cargado');
SELECT is((SELECT paid_total FROM public.service_orders WHERE id = :'srv'), 45000.00::NUMERIC, 'T-15 anular un cobro devuelve el saldo');
SELECT is((SELECT COUNT(*) FROM public.cash_movements WHERE session_id = :'sess' AND movement_type = 'out'), 1::BIGINT,
  'T-16 el efectivo anulado sale de la caja');
SELECT public.void_service_order(:'comp_a', :'ord', 'Orden duplicada');
SELECT is((SELECT status FROM public.service_orders WHERE id = :'ord'), 'voided', 'T-17 una orden sin cobros se anula');

-- 5. Finanzas
SELECT is((public.financial_summary(:'comp_a', CURRENT_DATE - 7, CURRENT_DATE) ->> 'service_collections_total')::NUMERIC, 45000.00::NUMERIC,
  'T-18 Finanzas suma los cobros vigentes');
SELECT is((public.financial_summary(:'comp_a', CURRENT_DATE - 7, CURRENT_DATE) -> 'payments_by_method' ->> 'transferencia')::NUMERIC, 25000.00::NUMERIC,
  'T-19 los cobros entran en lo cobrado por medio de pago');
SELECT is((public.financial_summary(:'comp_a', CURRENT_DATE - 7, CURRENT_DATE) ->> 'service_receivable_total')::NUMERIC, 15000.00::NUMERIC,
  'T-20 Finanzas informa el saldo pendiente');

-- 6. Permisos y aislamiento
SET LOCAL "request.jwt.claim.sub" = 'aaaa0051-0000-0000-0000-000000000002';
SELECT throws_like(format($q$SELECT public.upsert_service_order(%L, NULL, 'atmosferico', CURRENT_DATE, 'X', NULL, NULL, NULL, NULL, NULL, 100, NULL, NULL)$q$, :'comp_a'),
  '%permiso%', 'T-21 un empleado sin permiso no carga servicios');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0051-0000-0000-0000-000000000003';
SELECT is((SELECT COUNT(*) FROM public.service_orders WHERE company_id = :'comp_a'), 0::BIGINT, 'T-22 otra empresa no ve los servicios');

SELECT * FROM finish();
ROLLBACK;
