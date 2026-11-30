-- ============================================================================
-- SUITE DE PRUEBAS (pgTAP) - MÓDULO COMIDAS Y MOSTRADOR
-- Módulo: combos (stock por componente), promos de cocina sin stock, número de pedido,
--         idempotencia, anulación, devolución, permisos y aislamiento entre empresas
-- Estado: SUITE AISLADA E INDEPENDIENTE (Transacción con ROLLBACK)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(16);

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
  ('aaaa0045-0000-0000-0000-000000000001', 'admin_food_a@stockly.local'),
  ('aaaa0045-0000-0000-0000-000000000002', 'empleado_food_a@stockly.local'),
  ('aaaa0045-0000-0000-0000-000000000003', 'admin_food_b@stockly.local');

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000001';
SELECT public.create_company('Empresa Comidas Alpha', NULL) AS comp_a \gset
SELECT public.invite_user_to_company(:'comp_a', 'empleado_food_a@stockly.local', 'employee') AS tok_emp \gset
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000002';
SELECT public.accept_company_invitation(:'tok_emp');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000003';
SELECT public.create_company('Empresa Comidas Beta', NULL) AS comp_b \gset
RESET ROLE;

INSERT INTO public.products (company_id, sku, name, unit, selling_price, current_stock) VALUES
  (:'comp_a', 'PLA', 'Placer', 'unidad', 1000.00, 10),
  (:'comp_a', 'ALF', 'Alfajor', 'unidad', 800.00, 10),
  (:'comp_b', 'AJE', 'Ajeno', 'unidad', 500.00, 10);
SELECT id AS placer FROM public.products WHERE company_id = :'comp_a' AND sku = 'PLA' \gset
SELECT id AS alfajor FROM public.products WHERE company_id = :'comp_a' AND sku = 'ALF' \gset
SELECT id AS ajeno FROM public.products WHERE company_id = :'comp_b' AND sku = 'AJE' \gset

INSERT INTO public.food_combos (company_id, name, price) VALUES
  (:'comp_a', 'Placer + alfajor', 1500.00),
  (:'comp_a', 'Combo apagado', 100.00),
  (:'comp_b', 'Combo ajeno', 100.00);
SELECT id AS combo FROM public.food_combos WHERE company_id = :'comp_a' AND name = 'Placer + alfajor' \gset
SELECT id AS combo_off FROM public.food_combos WHERE company_id = :'comp_a' AND name = 'Combo apagado' \gset
SELECT id AS combo_b FROM public.food_combos WHERE company_id = :'comp_b' \gset
UPDATE public.food_combos SET is_active = false WHERE id = :'combo_off';
INSERT INTO public.food_combo_items (company_id, combo_id, product_id, quantity) VALUES
  (:'comp_a', :'combo', :'placer', 1),
  (:'comp_a', :'combo', :'alfajor', 1),
  (:'comp_a', :'combo_off', :'placer', 1),
  (:'comp_b', :'combo_b', :'ajeno', 1);

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000001';
SELECT public.open_cash_session(:'comp_a', 5000, NULL);

-- 1. Una promo de cocina: producto sin control de stock y solo del módulo
SELECT public.create_food_product(:'comp_a', 'Promo asado', 9000.00, true) AS promo \gset
SELECT ok((SELECT NOT tracks_stock AND food_only FROM public.products WHERE id = :'promo'), 'T-01 la promo de cocina no controla stock y es solo del módulo');
SELECT ok(EXISTS (SELECT 1 FROM public.food_kitchen_products WHERE product_id = :'promo'), 'T-02 la promo queda marcada para cocina');

-- 3-5. Venta de 2 combos: precio del combo, stock por componente, pedido número 1
SELECT public.process_food_sale(:'comp_a', 'bbbb0045-0000-0000-0000-000000000001',
  format('[{"combo_id": "%s", "quantity": 2}]', :'combo')::JSONB,
  '[{"method": "efectivo", "amount": 3000}]'::JSONB, 'Marta', 'sin hielo', '[{"name": "x"}]'::JSONB) AS r1 \gset
SELECT is((SELECT total_amount FROM public.sales WHERE id = (:'r1'::JSONB ->> 'sale_id')::UUID), 3000.00::NUMERIC, 'T-03 el total sale del precio del combo');
SELECT is((SELECT string_agg(name || '=' || current_stock, ',' ORDER BY name) FROM public.products WHERE id IN (:'placer', :'alfajor')),
  'Alfajor=8.00,Placer=8.00', 'T-04 se descuenta cada componente por cantidad de combos');
SELECT is((:'r1'::JSONB ->> 'order_number')::INT, 1, 'T-05 el primer pedido del día es el número 1');
SELECT is((SELECT description || '/' || quantity FROM public.sale_items WHERE sale_id = (:'r1'::JSONB ->> 'sale_id')::UUID), 'Placer + alfajor/2.00', 'T-06 la línea de venta lleva el nombre del combo');

-- 7. Reintento con la misma clave: mismo pedido y sin descontar de nuevo
SELECT is((public.process_food_sale(:'comp_a', 'bbbb0045-0000-0000-0000-000000000001',
  format('[{"combo_id": "%s", "quantity": 2}]', :'combo')::JSONB,
  '[{"method": "efectivo", "amount": 3000}]'::JSONB, 'Marta', 'sin hielo', '[{"name": "x"}]'::JSONB) ->> 'order_number')::INT, 1,
  'T-07 el reintento devuelve el mismo pedido');

-- 8-9. Promo de cocina: se vende sin stock y no mueve nada; el pedido siguiente es el 2
SELECT public.process_food_sale(:'comp_a', 'bbbb0045-0000-0000-0000-000000000002',
  format('[{"product_id": "%s", "quantity": 1}]', :'promo')::JSONB,
  '[{"method": "efectivo", "amount": 9000}]'::JSONB, NULL, NULL, '[]'::JSONB) AS r2 \gset
SELECT is((SELECT count(*)::INT FROM public.stock_movements WHERE reference_sale_id = (:'r2'::JSONB ->> 'sale_id')::UUID), 0, 'T-08 la promo de cocina no genera movimientos de stock');
SELECT is((:'r2'::JSONB ->> 'order_number')::INT, 2, 'T-09 el segundo pedido es el número 2');

-- 10. Anular la venta de combos repone los componentes
SELECT public.cancel_sale(:'comp_a', (:'r1'::JSONB ->> 'sale_id')::UUID, 'Prueba de anulación del combo');
SELECT is((SELECT string_agg(name || '=' || current_stock, ',' ORDER BY name) FROM public.products WHERE id IN (:'placer', :'alfajor')),
  'Alfajor=10.00,Placer=10.00', 'T-10 anular repone el stock de los componentes');

-- 11-12. Combos inválidos
SELECT throws_ok(
  format($q$SELECT public.process_food_sale(%L, 'bbbb0045-0000-0000-0000-000000000003', '[{"combo_id": "%s", "quantity": 1}]'::JSONB, '[{"method": "efectivo", "amount": 100}]'::JSONB)$q$, :'comp_a', :'combo_off'),
  NULL, 'T-11 un combo desactivado no se vende');
SELECT throws_ok(
  format($q$SELECT public.process_food_sale(%L, 'bbbb0045-0000-0000-0000-000000000004', '[{"combo_id": "%s", "quantity": 1}]'::JSONB, '[{"method": "efectivo", "amount": 100}]'::JSONB)$q$, :'comp_a', :'combo_b'),
  NULL, 'T-12 no se puede vender el combo de otra empresa');

-- 13. El empleado sin permiso de Comidas no vende
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000002';
SELECT throws_ok(
  format($q$SELECT public.process_food_sale(%L, 'bbbb0045-0000-0000-0000-000000000005', '[{"combo_id": "%s", "quantity": 1}]'::JSONB, '[{"method": "efectivo", "amount": 1500}]'::JSONB)$q$, :'comp_a', :'combo'),
  NULL, 'T-13 el empleado sin permiso no puede vender comidas');
SELECT is((SELECT count(*)::INT FROM public.food_combos WHERE company_id = :'comp_a'), 0, 'T-14 el empleado sin permiso no ve los combos');

-- 15. Con permiso de operar sí vende (sin descuento: el combo ya trae su precio)
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000001';
SELECT public.set_module_permissions(:'comp_a', '{"comidas": "operate"}'::JSONB);
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000002';
SELECT is((public.process_food_sale(:'comp_a', 'bbbb0045-0000-0000-0000-000000000006',
  format('[{"combo_id": "%s", "quantity": 1}]', :'combo')::JSONB,
  '[{"method": "efectivo", "amount": 1500}]'::JSONB) ->> 'order_number')::INT, 3, 'T-15 con permiso, el empleado vende y el pedido sigue la numeración');

-- 16. El permiso se puede consultar (también el de facturación, que faltaba en la lista)
SET LOCAL "request.jwt.claim.sub" = 'aaaa0045-0000-0000-0000-000000000001';
SELECT ok((SELECT count(*) = 2 FROM public.get_module_permissions(:'comp_a') WHERE module IN ('comidas', 'facturacion')), 'T-16 comidas y facturación figuran en los permisos');

SELECT * FROM finish();
ROLLBACK;
