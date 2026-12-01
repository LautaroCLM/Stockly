-- ============================================================================
-- SUITE DE PRUEBAS (pgTAP) - AUDITORÍA DE DESCARGAS DE RESPALDO
-- Módulo: solo el administrador registra la descarga, validaciones y aislamiento
-- Estado: SUITE AISLADA E INDEPENDIENTE (Transacción con ROLLBACK)
-- ============================================================================

BEGIN;

CREATE EXTENSION IF NOT EXISTS pgtap;

SELECT plan(5);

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
  ('aaaa0047-0000-0000-0000-000000000001', 'admin_bk_a@stockly.local'),
  ('aaaa0047-0000-0000-0000-000000000002', 'empleado_bk_a@stockly.local'),
  ('aaaa0047-0000-0000-0000-000000000003', 'admin_bk_b@stockly.local');

SET LOCAL ROLE authenticated;
SET LOCAL "request.jwt.claim.sub" = 'aaaa0047-0000-0000-0000-000000000001';
SELECT public.create_company('Empresa Respaldo Alpha', NULL) AS comp_a \gset
SELECT public.invite_user_to_company(:'comp_a', 'empleado_bk_a@stockly.local', 'employee') AS tok_emp \gset
SET LOCAL "request.jwt.claim.sub" = 'aaaa0047-0000-0000-0000-000000000002';
SELECT public.accept_company_invitation(:'tok_emp');
SET LOCAL "request.jwt.claim.sub" = 'aaaa0047-0000-0000-0000-000000000003';
SELECT public.create_company('Empresa Respaldo Beta', NULL) AS comp_b \gset

SET LOCAL "request.jwt.claim.sub" = 'aaaa0047-0000-0000-0000-000000000001';
SELECT public.log_backup_download(:'comp_a', ARRAY['productos', 'ventas'], 'last_year');
SELECT is((SELECT count(*)::INT FROM public.audit_log WHERE company_id = :'comp_a' AND table_name = 'backup_exports'), 1, 'T-01 el administrador deja constancia de la descarga');
SELECT is((SELECT new_data ->> 'period' FROM public.audit_log WHERE company_id = :'comp_a' AND table_name = 'backup_exports'), 'last_year', 'T-02 queda guardado el período');

SELECT throws_ok(format($q$SELECT public.log_backup_download(%L, ARRAY['productos'], 'siempre')$q$, :'comp_a'), NULL, 'T-03 un período inválido se rechaza');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0047-0000-0000-0000-000000000002';
SELECT throws_ok(format($q$SELECT public.log_backup_download(%L, ARRAY['productos'], 'all')$q$, :'comp_a'), NULL, 'T-04 un empleado no puede registrar descargas');

SET LOCAL "request.jwt.claim.sub" = 'aaaa0047-0000-0000-0000-000000000003';
SELECT throws_ok(format($q$SELECT public.log_backup_download(%L, ARRAY['productos'], 'all')$q$, :'comp_a'), NULL, 'T-05 el administrador de otra empresa tampoco');

SELECT * FROM finish();
ROLLBACK;
