-- ============================================================================
-- MIGRACIÓN: COMANDA DE COCINA OPCIONAL EN EL MOSTRADOR
--
-- El mostrador de Comidas también sirve como venta rápida de kiosco. Cada empresa decide si usa
-- la comanda de cocina (número de pedido del día, nombre del cliente, aclaraciones e impresión).
--   * true  (por defecto): como hasta ahora; la venta pasa por process_food_sale.
--   * false: venta rápida sin cocina; el frontend registra una venta normal con process_sale.
-- Las empresas de tipo kiosco arrancan sin cocina. Al cambiar el tipo de negocio a kiosco se apaga
-- y a gastronomía se enciende; después el administrador lo puede cambiar cuando quiera.
-- ============================================================================

ALTER TABLE public.companies
  ADD COLUMN IF NOT EXISTS food_kitchen_enabled BOOLEAN NOT NULL DEFAULT true;

COMMENT ON COLUMN public.companies.food_kitchen_enabled IS
  'El mostrador usa comanda de cocina (pedido numerado). false: venta rápida de kiosco, sin cocina.';

UPDATE public.companies SET food_kitchen_enabled = false WHERE business_type = 'kiosco';

-- ----------------------------------------------------------------------------
-- 1. CAMBIAR LA OPCIÓN (solo el administrador, auditado)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_company_food_kitchen(p_company_id UUID, p_enabled BOOLEAN)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_old BOOLEAN;
BEGIN
  PERFORM private.assert_company_role(p_company_id, 'master_admin');
  IF p_enabled IS NULL THEN
    RAISE EXCEPTION 'Indicá si el mostrador usa comanda de cocina.';
  END IF;

  SELECT c.food_kitchen_enabled INTO v_old FROM public.companies c WHERE c.id = p_company_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa no encontrada.';
  END IF;
  IF v_old = p_enabled THEN
    RETURN;
  END IF;

  UPDATE public.companies SET food_kitchen_enabled = p_enabled, updated_at = pg_catalog.now() WHERE id = p_company_id;

  INSERT INTO public.audit_log (company_id, table_name, record_id, action, old_data, new_data, performed_by, actor_role)
  VALUES (
    p_company_id, 'companies', p_company_id::TEXT, 'UPDATE',
    pg_catalog.jsonb_build_object('food_kitchen_enabled', v_old),
    pg_catalog.jsonb_build_object('food_kitchen_enabled', p_enabled),
    auth.uid(), 'master_admin'
  );
END;
$$;

REVOKE ALL ON FUNCTION public.set_company_food_kitchen(UUID, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_company_food_kitchen(UUID, BOOLEAN) TO authenticated;

-- ----------------------------------------------------------------------------
-- 2. EL TIPO DE NEGOCIO PROPONE LA OPCIÓN (kiosco: sin cocina; gastronomía: con cocina)
-- ----------------------------------------------------------------------------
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
  UPDATE public.companies
  SET business_type = p_business_type,
      food_kitchen_enabled = CASE p_business_type
        WHEN 'kiosco' THEN false
        WHEN 'gastronomia' THEN true
        ELSE food_kitchen_enabled
      END
  WHERE id = p_company_id;
END;
$$;

REVOKE ALL ON FUNCTION public.set_company_business_type(UUID, TEXT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.set_company_business_type(UUID, TEXT) TO authenticated;
