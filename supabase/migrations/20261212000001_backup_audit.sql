-- ============================================================================
-- MIGRACIÓN: AUDITORÍA DE LAS DESCARGAS DE RESPALDO
--
-- El respaldo se arma en la PC del administrador con los datos que ya puede leer. Esta función
-- solo deja constancia en la auditoría de quién lo descargó, cuándo y qué incluyó.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.log_backup_download(p_company_id UUID, p_sheets TEXT[], p_period TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM private.assert_company_role(p_company_id, 'master_admin');
  IF p_period IS NULL OR p_period NOT IN ('all', 'last_year') THEN
    RAISE EXCEPTION 'Período inválido.';
  END IF;
  IF p_sheets IS NULL OR pg_catalog.cardinality(p_sheets) = 0 OR pg_catalog.cardinality(p_sheets) > 30 THEN
    RAISE EXCEPTION 'Elegí al menos una hoja para el respaldo.';
  END IF;

  INSERT INTO public.audit_log (company_id, table_name, record_id, action, old_data, new_data, performed_by, actor_role)
  VALUES (
    p_company_id, 'backup_exports', gen_random_uuid()::TEXT, 'INSERT', NULL,
    pg_catalog.jsonb_build_object('sheets', p_sheets, 'period', p_period),
    auth.uid(), 'master_admin'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.log_backup_download(UUID, TEXT[], TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.log_backup_download(UUID, TEXT[], TEXT) TO authenticated;
