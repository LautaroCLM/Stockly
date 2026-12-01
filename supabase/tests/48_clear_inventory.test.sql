-- ============================================================================
-- SUITE DE PRUEBAS (pgTAP) - VACIAR EL INVENTARIO
-- Módulo: permisos, confirmación, historial y tandas
-- Estado: SUITE AISLADA E INDEPENDIENTE (Transacción con ROLLBACK)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(14);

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
  ('aaaa0048-0000-0000-0000-000000000001', 'admin_ci_a@stockly.local'),
  ('aaaa0048-0000-0000-0000-000000000002', 'empleado_ci_a@stockly.local'),
  ('aaaa0048-0000-0000-0000-000000000003', 'admin_ci_b@stockly.local');

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0048-0000-0000-0000-000000000001';
SELECT public.create_company('Empresa Vaciar Alpha', NULL) AS comp_a \gset
SELECT public.invite_user_to_company(:'comp_a', 'empleado_ci_a@stockly.local', 'employee') AS tok_emp \gset
SET LOCAL "request.jwt.claim.sub" = 'aaaa0048-0000-0000-0000-000000000002';
SELECT public.accept_company_invitation(:'tok_emp');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0048-0000-0000-0000-000000000003';
SELECT public.create_company('Empresa Vaciar Beta', NULL) AS comp_b \gset
RESET ROLE;

INSERT INTO public.products (company_id, sku, name, unit, selling_price, current_stock) VALUES
  (:'comp_a', 'LIM1', 'Limpio uno', 'unidad', 100.00, 0),
  (:'comp_a', 'LIM2', 'Limpio dos', 'unidad', 100.00, 0),
  (:'comp_a', 'LIM3', 'Limpio tres', 'unidad', 100.00, 0),
  (:'comp_a', 'HIS1', 'Con historial', 'unidad', 100.00, 0),
  (:'comp_b', 'AJE', 'Ajeno', 'unidad', 100.00, 0);
SELECT id AS hist FROM public.products WHERE company_id = :'comp_a' AND sku = 'HIS1' \gset
INSERT INTO public.stock_movements (company_id, product_id, direction, reason, quantity, previous_stock, new_stock, created_by, warehouse_id)
SELECT :'comp_a', :'hist', 'increase', 'initial_load', 5, 0, 5, 'aaaa0048-0000-0000-0000-000000000001',
       (SELECT id FROM public.warehouses WHERE company_id = :'comp_a' LIMIT 1);

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0048-0000-0000-0000-000000000002';
SELECT throws_ok(format($q$SELECT public.clear_inventory(%L, 'deactivate', 'Empresa Vaciar Alpha')$q$, :'comp_a'), NULL, 'T-01 un empleado no puede vaciar el inventario');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0048-0000-0000-0000-000000000003';
SELECT throws_ok(format($q$SELECT public.clear_inventory(%L, 'deactivate', 'Empresa Vaciar Alpha')$q$, :'comp_a'), NULL, 'T-02 el administrador de otra empresa tampoco');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0048-0000-0000-0000-000000000001';
SELECT throws_ok(format($q$SELECT public.clear_inventory(%L, 'delete', 'otro nombre')$q$, :'comp_a'), NULL, 'T-03 con un nombre distinto no hace nada');
SELECT throws_ok(format($q$SELECT public.clear_inventory(%L, 'explotar', 'Empresa Vaciar Alpha')$q$, :'comp_a'), NULL, 'T-04 una acción inválida se rechaza');
SELECT is((SELECT count(*)::INT FROM public.products WHERE company_id = :'comp_a'), 4, 'T-05 nada cambió con los intentos rechazados');

SELECT is((public.clear_inventory(:'comp_a', 'delete', 'empresa vaciar alpha', 2) ->> 'deleted')::INT, 2, 'T-06 borra por tandas y acepta el nombre sin importar mayúsculas');
SELECT is((public.clear_inventory(:'comp_a', 'delete', 'Empresa Vaciar Alpha', 2) ->> 'deleted')::INT, 1, 'T-07 la segunda tanda borra el que faltaba');
SELECT is((SELECT count(*)::INT FROM public.products WHERE company_id = :'comp_a' AND sku LIKE 'LIM%'), 0, 'T-08 los productos sin historial se borraron');
SELECT is((public.clear_inventory(:'comp_a', 'delete', 'Empresa Vaciar Alpha') ->> 'remaining')::INT, 0, 'T-09 el que tiene historial se desactiva y no queda nada pendiente');
SELECT is((SELECT is_active FROM public.products WHERE id = :'hist'), false, 'T-10 el producto con historial sigue existiendo, desactivado');
SELECT is((public.clear_inventory(:'comp_a', 'reactivate', '') ->> 'reactivated')::INT, 1, 'T-11 reactivar los vuelve a dejar activos');
RESET ROLE;
SELECT is((SELECT count(*)::INT FROM public.products WHERE company_id = :'comp_b'), 1, 'T-12 los productos de otra empresa no se tocan');
SET LOCAL ROLE authenticated;
SELECT is((SELECT count(*)::INT FROM public.audit_log WHERE company_id = :'comp_a' AND table_name = 'inventory_clear'), 4, 'T-13 cada tanda queda en la auditoría');
SELECT is((public.clear_inventory(:'comp_a', 'deactivate', 'Empresa Vaciar Alpha') ->> 'deactivated')::INT, 1, 'T-14 desactivar deja todo inactivo sin borrar');

SELECT * FROM finish();
ROLLBACK;
