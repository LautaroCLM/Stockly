-- ============================================================================
-- SUITE DE PRUEBAS (pgTAP) - MÁQUINAS: TRABAJOS, COMBUSTIBLE, MANTENIMIENTO
-- Módulo: machine_jobs, register_machine_expense, list_machine_expenses, machine_stats
-- Estado: SUITE AISLADA E INDEPENDIENTE (Transacción con ROLLBACK)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(18);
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
  ('aaaa0050-0000-0000-0000-000000000001', 'admin_maq_a@stockly.local'),
  ('aaaa0050-0000-0000-0000-000000000002', 'empleado_maq_a@stockly.local'),
  ('aaaa0050-0000-0000-0000-000000000003', 'admin_maq_b@stockly.local');

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0050-0000-0000-0000-000000000001';
SELECT public.create_company('Empresa Máquinas Alpha', NULL) AS comp_a \gset
SELECT public.invite_user_to_company(:'comp_a', 'empleado_maq_a@stockly.local', 'employee') AS tok_emp \gset
SELECT public.upsert_machine(:'comp_a', NULL, 'Retro 01', 'retroexcavadora', NULL, NULL, NULL, NULL, 'active', NULL) AS mach \gset
SELECT public.upsert_machine(:'comp_a', NULL, 'Vieja', 'camion', NULL, NULL, NULL, NULL, 'inactive', NULL) AS mach_off \gset
SET LOCAL "request.jwt.claim.sub" = 'aaaa0050-0000-0000-0000-000000000002';
SELECT public.accept_company_invitation(:'tok_emp');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0050-0000-0000-0000-000000000003';
SELECT public.create_company('Empresa Máquinas Beta', NULL) AS comp_b \gset

-- 1. Trabajos
SET LOCAL "request.jwt.claim.sub" = 'aaaa0050-0000-0000-0000-000000000001';
SELECT public.create_machine_job(:'comp_a', :'mach', CURRENT_DATE - 1, 'Juan Pérez', 'Carlos', '08:00', '12:30', 4.5, 15000.00, 'Zanja') AS job \gset
SELECT is((SELECT total FROM public.machine_jobs WHERE id = :'job'), 67500.00::NUMERIC, 'T-01 el total es horas por precio por hora');
SELECT public.create_machine_job(:'comp_a', :'mach', CURRENT_DATE - 1, NULL, NULL, NULL, NULL, 2, 10000, NULL) AS job2 \gset
SELECT is((SELECT customer_name FROM public.machine_jobs WHERE id = :'job2'), NULL, 'T-02 cliente y horarios son opcionales');
SELECT throws_like(format($q$SELECT public.create_machine_job(%L, %L, CURRENT_DATE, NULL, NULL, NULL, NULL, 0, 100, NULL)$q$, :'comp_a', :'mach'),
  '%mayores a 0%', 'T-03 las horas deben ser mayores a 0');
SELECT throws_like(format($q$SELECT public.create_machine_job(%L, %L, CURRENT_DATE + 5, NULL, NULL, NULL, NULL, 1, 100, NULL)$q$, :'comp_a', :'mach'),
  '%futura%', 'T-04 la fecha no puede ser futura');
SELECT throws_like(format($q$SELECT public.create_machine_job(%L, %L, CURRENT_DATE, NULL, NULL, NULL, NULL, 1, 100, NULL)$q$, :'comp_a', :'mach_off'),
  '%inactiva%', 'T-05 no se cargan trabajos a una máquina inactiva');
SELECT throws_like(format($q$SELECT public.create_machine_job(%L, %L, CURRENT_DATE, NULL, NULL, '08:00', NULL, 1, 100, NULL)$q$, :'comp_a', :'mach'),
  '%inicio y la de fin%', 'T-06 inicio sin fin no se acepta');

-- 2. Anulación
SELECT throws_like(format($q$SELECT public.void_machine_job(%L, %L, '  ')$q$, :'comp_a', :'job2'), '%motivo%', 'T-07 anular pide motivo');
SELECT public.void_machine_job(:'comp_a', :'job2', 'Cargado dos veces');
SELECT is((SELECT status FROM public.machine_jobs WHERE id = :'job2'), 'voided', 'T-08 el trabajo queda anulado');
SELECT throws_like(format($q$SELECT public.void_machine_job(%L, %L, 'otra vez')$q$, :'comp_a', :'job2'), '%ya anulado%', 'T-09 no se anula dos veces');

-- 3. Combustible y mantenimiento como gastos
SELECT public.register_machine_expense(:'comp_a', :'mach', 'combustible', CURRENT_DATE - 1, NULL, 50000, 'transferencia', false, 40, 1250.5, NULL) AS fuel \gset
SELECT is((SELECT category || '|' || machine_id::TEXT FROM public.expenses WHERE id = :'fuel'), 'combustible|' || :'mach',
  'T-10 el combustible queda como gasto de la máquina');
SELECT throws_like(format($q$SELECT public.register_machine_expense(%L, %L, 'combustible', CURRENT_DATE, NULL, 100, 'efectivo', false, NULL, NULL, NULL)$q$, :'comp_a', :'mach'),
  '%litros%', 'T-11 el combustible pide litros');
SELECT throws_like(format($q$SELECT public.register_machine_expense(%L, %L, 'mantenimiento', CURRENT_DATE, NULL, 100, 'efectivo', false, NULL, NULL, NULL)$q$, :'comp_a', :'mach'),
  '%tipo de mantenimiento%', 'T-12 el mantenimiento pide el tipo');
SELECT throws_like(format($q$SELECT public.register_machine_expense(%L, %L, 'mantenimiento', CURRENT_DATE, NULL, 100, 'transferencia', true, NULL, NULL, 'service')$q$, :'comp_a', :'mach'),
  '%efectivo%', 'T-13 solo el efectivo sale de la caja');
SELECT public.register_machine_expense(:'comp_a', :'mach', 'mantenimiento', CURRENT_DATE - 1, 'Cambio de aceite', 20000, 'efectivo', false, NULL, 1260, 'service');
SELECT is((SELECT COUNT(*) FROM public.list_machine_expenses(:'comp_a', 'mantenimiento', CURRENT_DATE - 30, CURRENT_DATE)), 1::BIGINT,
  'T-14 el listado de mantenimiento trae lo cargado');

-- 4. Rentabilidad
SELECT is(
  (SELECT income_total::TEXT || '|' || expenses_total::TEXT || '|' || fuel_liters::TEXT || '|' || hours_total::TEXT
   FROM public.machine_stats(:'comp_a', CURRENT_DATE - 30, CURRENT_DATE) WHERE machine_id = :'mach'),
  '67500.00|70000.00|40.00|4.50', 'T-15 las estadísticas ignoran lo anulado y suman ingresos, gastos y litros');

-- 5. Permisos y aislamiento
SET LOCAL "request.jwt.claim.sub" = 'aaaa0050-0000-0000-0000-000000000002';
SELECT throws_like(format($q$SELECT public.create_machine_job(%L, %L, CURRENT_DATE, NULL, NULL, NULL, NULL, 1, 100, NULL)$q$, :'comp_a', :'mach'),
  '%permiso%', 'T-16 un empleado sin permiso de Máquinas no carga trabajos');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0050-0000-0000-0000-000000000003';
SELECT is((SELECT COUNT(*) FROM public.machine_jobs WHERE company_id = :'comp_a'), 0::BIGINT, 'T-17 otra empresa no ve los trabajos');
SELECT throws_like(format($q$SELECT public.create_machine_job(%L, %L, CURRENT_DATE, NULL, NULL, NULL, NULL, 1, 100, NULL)$q$, :'comp_b', :'mach'),
  '%máquina de esta empresa%', 'T-18 no se cargan trabajos a una máquina de otra empresa');

SELECT * FROM finish();
ROLLBACK;
