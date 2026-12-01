-- ============================================================================
-- SUITE DE PRUEBAS (pgTAP) - TIPO DE NEGOCIO DE LA EMPRESA
-- Módulo: valor por defecto, cambio solo por el administrador, valores válidos, aislamiento
-- Estado: SUITE AISLADA E INDEPENDIENTE (Transacción con ROLLBACK)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(6);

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
  ('aaaa0046-0000-0000-0000-000000000001', 'admin_bt_a@stockly.local'),
  ('aaaa0046-0000-0000-0000-000000000002', 'empleado_bt_a@stockly.local'),
  ('aaaa0046-0000-0000-0000-000000000003', 'admin_bt_b@stockly.local');

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0046-0000-0000-0000-000000000001';
SELECT public.create_company('Empresa Tipo Alpha', NULL) AS comp_a \gset
SELECT public.invite_user_to_company(:'comp_a', 'empleado_bt_a@stockly.local', 'employee') AS tok_emp \gset
SET LOCAL "request.jwt.claim.sub" = 'aaaa0046-0000-0000-0000-000000000002';
SELECT public.accept_company_invitation(:'tok_emp');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0046-0000-0000-0000-000000000003';
SELECT public.create_company('Empresa Tipo Beta', NULL) AS comp_b \gset

SET LOCAL "request.jwt.claim.sub" = 'aaaa0046-0000-0000-0000-000000000001';

SELECT is((SELECT business_type FROM public.companies WHERE id = :'comp_a'), 'general', 'T-01 una empresa nueva arranca como general');

SELECT public.set_company_business_type(:'comp_a', 'kiosco');
SELECT is((SELECT business_type FROM public.companies WHERE id = :'comp_a'), 'kiosco', 'T-02 el administrador cambia el tipo de negocio');

SELECT throws_ok(format($q$SELECT public.set_company_business_type(%L, 'inventado')$q$, :'comp_a'), NULL, 'T-03 un tipo inválido se rechaza');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0046-0000-0000-0000-000000000002';
SELECT throws_ok(format($q$SELECT public.set_company_business_type(%L, 'todo')$q$, :'comp_a'), NULL, 'T-04 un empleado no puede cambiarlo');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0046-0000-0000-0000-000000000003';
SELECT throws_ok(format($q$SELECT public.set_company_business_type(%L, 'todo')$q$, :'comp_a'), NULL, 'T-05 el administrador de otra empresa no puede cambiarlo');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0046-0000-0000-0000-000000000002';
SELECT is((SELECT business_type FROM public.companies WHERE id = :'comp_a'), 'kiosco', 'T-06 el empleado lo puede leer');

SELECT * FROM finish();
ROLLBACK;
