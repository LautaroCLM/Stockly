-- ============================================================================
-- SUITE DE PRUEBAS (pgTAP) - ADMINISTRACIÓN DE LA PLATAFORMA
-- Módulo: regla de acceso por mensualidad, suspensión de empresas y usuarios,
-- bloqueo en la base, aislamiento del super-admin y auditoría.
-- Estado: SUITE AISLADA E INDEPENDIENTE (Transacción con ROLLBACK)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(28);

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

-- Regla pura de acceso
SELECT is(private.platform_access_state(NULL, 'exempt', '2026-01-01', 10, NULL, '2030-01-01'), 'active', 'R-01 exenta: siempre habilitada');
SELECT is(private.platform_access_state(now(), 'exempt', '2026-01-01', 10, NULL, '2026-01-02'), 'suspended', 'R-02 suspendida gana sobre exenta');
SELECT is(private.platform_access_state(NULL, 'monthly', '2026-01-01', 10, '2026-11-01', '2026-12-10'), 'active', 'R-03 noviembre pago: habilitada hasta el 10/12');
SELECT is(private.platform_access_state(NULL, 'monthly', '2026-01-01', 10, '2026-11-01', '2026-12-11'), 'unpaid', 'R-04 al día siguiente de la gracia: impaga');
SELECT is(private.platform_access_state(NULL, 'monthly', '2026-12-01', 10, NULL, '2026-12-11'), 'active', 'R-05 sin pagos: gracia desde el alta en mensual');
SELECT is(private.platform_access_state(NULL, 'monthly', '2026-12-01', 10, NULL, '2026-12-12'), 'unpaid', 'R-06 sin pagos y vencida la gracia: impaga');
SELECT is(private.platform_access_until('monthly', '2026-01-01', 0, '2027-02-01'), '2027-02-28'::date, 'R-07 fin de mes correcto (febrero)');

INSERT INTO auth.users (id, email) VALUES
  ('aaaa0049-0000-0000-0000-000000000001', 'super_pl@stockly.local'),
  ('aaaa0049-0000-0000-0000-000000000002', 'owner_pl_a@stockly.local');
INSERT INTO public.platform_admins (user_id) VALUES ('aaaa0049-0000-0000-0000-000000000001');

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000002';
SELECT public.create_company('Empresa Plataforma Alpha', NULL) AS comp_a \gset

SELECT is((public.get_my_platform_access() -> 'blocked_companies'), '[]'::jsonb, 'T-01 empresa nueva: activa y exenta');
SELECT is(public.is_platform_admin(), false, 'T-02 un usuario común no es super-admin');
SELECT throws_ok('SELECT * FROM public.platform_list_companies()', NULL, 'T-03 un usuario común no lista empresas');
SELECT throws_ok(format($q$SELECT public.platform_set_company_suspended(%L, true, 'x')$q$, :'comp_a'), NULL, 'T-04 un usuario común no suspende');
SELECT throws_ok('SELECT count(*) FROM public.platform_admins', '42501', NULL, 'T-05 la tabla de super-admins no se lee desde el cliente');
SELECT throws_ok($q$INSERT INTO public.platform_admins (user_id) VALUES ('aaaa0049-0000-0000-0000-000000000002')$q$, '42501', NULL, 'T-06 nadie se agrega como super-admin desde el cliente');

-- Suspensión de empresa
SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000001';
SELECT is(public.is_platform_admin(), true, 'T-07 el super-admin se reconoce');
SELECT public.platform_set_company_suspended(:'comp_a', true, 'Prueba');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000002';
SELECT is((SELECT count(*)::INT FROM public.companies WHERE id = :'comp_a'), 0, 'T-08 empresa suspendida: sin lectura por RLS');
SELECT throws_ok(format('SELECT * FROM public.get_module_permissions(%L)', :'comp_a'), NULL, 'T-09 empresa suspendida: las RPC fallan');
SELECT is((public.get_my_platform_access() -> 'blocked_companies' -> 0 ->> 'state'), 'suspended', 'T-10 el usuario ve el motivo del bloqueo');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000001';
SELECT public.platform_set_company_suspended(:'comp_a', false);
SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000002';
SELECT is((SELECT count(*)::INT FROM public.companies WHERE id = :'comp_a'), 1, 'T-11 al reactivar vuelve el acceso');

-- Mensualidad
SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000001';
SELECT public.platform_set_billing(:'comp_a', 'monthly', 0);
RESET ROLE;
UPDATE public.platform_company_status SET billing_since = private.platform_today() - 40 WHERE company_id = :'comp_a';
SET LOCAL ROLE authenticated;
SELECT is((SELECT access_state FROM public.platform_list_companies() WHERE company_id = :'comp_a'), 'unpaid', 'T-12 mensual sin pagos y sin gracia: impaga');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000002';
SELECT is((SELECT count(*)::INT FROM public.companies WHERE id = :'comp_a'), 0, 'T-13 empresa impaga: bloqueada en la base');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000001';
SELECT public.platform_record_payment(:'comp_a', (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date, (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date, 4500.00, 'Efectivo') AS pay_id \gset
SELECT is((SELECT access_state FROM public.platform_list_companies() WHERE company_id = :'comp_a'), 'active', 'T-14 al registrar el pago del mes se habilita');
SELECT throws_ok(format($q$SELECT public.platform_record_payment(%L, (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date, (now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::date)$q$, :'comp_a'), NULL, 'T-15 un período no se paga dos veces');

-- Suspensión de usuario
SELECT public.platform_set_user_suspended('aaaa0049-0000-0000-0000-000000000002', true, 'Prueba');
SELECT throws_ok($q$SELECT public.platform_set_user_suspended('aaaa0049-0000-0000-0000-000000000001', true)$q$, NULL, 'T-16 no se puede suspender a un super-admin');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000002';
SELECT is((public.get_my_platform_access() ->> 'user_suspended')::boolean, true, 'T-17 el usuario sabe que está suspendido');
SELECT is((SELECT count(*)::INT FROM public.companies WHERE id = :'comp_a'), 0, 'T-18 usuario suspendido: sin acceso a sus empresas');
SELECT throws_ok($q$SELECT public.create_company('Otra', NULL)$q$, NULL, 'T-19 usuario suspendido: no puede crear empresas');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000001';
SELECT public.platform_set_user_suspended('aaaa0049-0000-0000-0000-000000000002', false);
SET LOCAL "request.jwt.claim.sub" = 'aaaa0049-0000-0000-0000-000000000002';
SELECT is((SELECT count(*)::INT FROM public.companies WHERE id = :'comp_a'), 1, 'T-20 al reactivar al usuario vuelve el acceso');

RESET ROLE;
SELECT is((SELECT count(*)::INT FROM public.audit_log WHERE actor_role = 'platform_admin' AND performed_by = 'aaaa0049-0000-0000-0000-000000000001'), 6, 'T-21 cada acción del panel queda auditada');

SELECT * FROM finish();
ROLLBACK;
