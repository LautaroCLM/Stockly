-- ============================================================================
-- MIGRACIÓN: TIPO DE NEGOCIO DE LA EMPRESA (pack de módulos visibles)
--
-- El administrador elige qué tipo de negocio es la empresa (kiosco, ferretería, gastronomía,
-- constructora...). Define qué módulos se ven por defecto en el menú de cada persona.
-- Es solo visual: no cambia permisos. Cada persona puede mostrar u ocultar módulos en Mis preferencias.
-- 'general' es lo de siempre (las empresas que ya existen quedan así).
-- ============================================================================

ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS business_type TEXT NOT NULL DEFAULT 'general';

ALTER TABLE public.companies DROP CONSTRAINT IF EXISTS chk_companies_business_type;
ALTER TABLE public.companies ADD CONSTRAINT chk_companies_business_type
  CHECK (business_type IN ('general', 'kiosco', 'ferreteria', 'gastronomia', 'constructora', 'todo'));

COMMENT ON COLUMN public.companies.business_type IS
  'Tipo de negocio: define los módulos visibles por defecto en el menú (solo visual, no cambia permisos).';

CREATE OR REPLACE FUNCTION public.set_company_business_type(p_company_id UUID, p_business_type TEXT)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  PERFORM private.assert_company_role(p_company_id, 'master_admin');
  IF p_business_type IS NULL OR p_business_type NOT IN ('general', 'kiosco', 'ferreteria', 'gastronomia', 'constructora', 'todo') THEN
    RAISE EXCEPTION 'Tipo de negocio inválido.';
  END IF;
  UPDATE public.companies SET business_type = p_business_type WHERE id = p_company_id;
END;
$$;

REVOKE ALL ON FUNCTION public.set_company_business_type(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_company_business_type(UUID, TEXT) TO authenticated;
