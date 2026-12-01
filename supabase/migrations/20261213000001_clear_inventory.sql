-- ============================================================================
-- MIGRACIÓN: VACIAR EL INVENTARIO (desactivar, reactivar o borrar productos en tandas)
--
-- Solo el administrador. Los productos con historial (ventas, compras, movimientos de stock, documentos,
-- cambios de precio, lotes, transferencias o combos) nunca se borran: el historial los necesita. Al
-- "borrar", esos productos quedan desactivados. Se trabaja por tandas para no pasar el tiempo máximo de la
-- base: el cliente repite la llamada hasta que `remaining` llega a 0.
-- ============================================================================

-- Productos del inventario (no las promos de cocina) que no aparecen en ningún historial.
CREATE OR REPLACE FUNCTION private.deletable_products(p_company_id UUID)
RETURNS SETOF UUID
LANGUAGE sql
STABLE
SET search_path = ''
AS $$
  SELECT p.id
  FROM public.products p
  WHERE p.company_id = p_company_id
    AND NOT p.food_only
    AND NOT EXISTS (SELECT 1 FROM public.stock_movements x WHERE x.company_id = p.company_id AND x.product_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.sale_items x WHERE x.company_id = p.company_id AND x.product_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.purchase_items x WHERE x.company_id = p.company_id AND x.product_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.document_items x WHERE x.company_id = p.company_id AND x.product_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.price_change_items x WHERE x.company_id = p.company_id AND x.product_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.stock_lots x WHERE x.company_id = p.company_id AND x.product_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.stock_transfer_items x WHERE x.company_id = p.company_id AND x.product_id = p.id)
    AND NOT EXISTS (SELECT 1 FROM public.food_combo_items x WHERE x.company_id = p.company_id AND x.product_id = p.id);
$$;

REVOKE ALL ON FUNCTION private.deletable_products(UUID) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.clear_inventory(
  p_company_id UUID,
  p_mode TEXT,
  p_confirm_name TEXT,
  p_limit INT DEFAULT 500
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_company_name TEXT;
  v_ids UUID[];
  v_deleted INT := 0;
  v_deactivated INT := 0;
  v_reactivated INT := 0;
  v_remaining INT;
BEGIN
  PERFORM private.assert_company_role(p_company_id, 'master_admin');
  IF p_mode IS NULL OR p_mode NOT IN ('deactivate', 'reactivate', 'delete') THEN
    RAISE EXCEPTION 'Acción inválida.';
  END IF;
  IF p_limit IS NULL OR p_limit < 1 OR p_limit > 1000 THEN
    RAISE EXCEPTION 'El tamaño de la tanda debe estar entre 1 y 1000.';
  END IF;

  SELECT name INTO v_company_name FROM public.companies WHERE id = p_company_id FOR NO KEY UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa con ID % no encontrada.', p_company_id;
  END IF;
  -- Escribir el nombre de la empresa es la confirmación (no hace falta para reactivar)
  IF p_mode <> 'reactivate'
     AND pg_catalog.lower(pg_catalog.btrim(COALESCE(p_confirm_name, ''))) <> pg_catalog.lower(pg_catalog.btrim(v_company_name)) THEN
    RAISE EXCEPTION 'El nombre escrito no coincide con el de la empresa.';
  END IF;

  IF p_mode = 'reactivate' THEN
    WITH picked AS (
      SELECT id FROM public.products WHERE company_id = p_company_id AND NOT food_only AND NOT is_active ORDER BY id LIMIT p_limit FOR UPDATE
    ), changed AS (
      UPDATE public.products p SET is_active = true FROM picked WHERE p.id = picked.id RETURNING p.id
    )
    SELECT pg_catalog.count(*)::INT INTO v_reactivated FROM changed;
    SELECT pg_catalog.count(*)::INT INTO v_remaining FROM public.products WHERE company_id = p_company_id AND NOT food_only AND NOT is_active;

  ELSE
    IF p_mode = 'delete' THEN
      SELECT pg_catalog.array_agg(id) INTO v_ids FROM (
        SELECT id FROM private.deletable_products(p_company_id) AS id ORDER BY id LIMIT p_limit
      ) s;
      IF v_ids IS NOT NULL THEN
        -- Lo que se crea solo junto con cada producto, sin historial propio
        DELETE FROM public.price_list_items WHERE company_id = p_company_id AND product_id = ANY (v_ids);
        DELETE FROM public.product_stock WHERE company_id = p_company_id AND product_id = ANY (v_ids);
        DELETE FROM public.product_costs WHERE company_id = p_company_id AND product_id = ANY (v_ids);
        DELETE FROM public.products WHERE company_id = p_company_id AND id = ANY (v_ids);
        GET DIAGNOSTICS v_deleted = ROW_COUNT;
      END IF;
    END IF;

    -- Desactivar: todo lo que queda activo cuando no hay nada más para borrar (o siempre, en "desactivar")
    IF p_mode = 'deactivate' OR v_ids IS NULL THEN
      WITH picked AS (
        SELECT id FROM public.products WHERE company_id = p_company_id AND NOT food_only AND is_active ORDER BY id LIMIT p_limit FOR UPDATE
      ), changed AS (
        UPDATE public.products p SET is_active = false FROM picked WHERE p.id = picked.id RETURNING p.id
      )
      SELECT pg_catalog.count(*)::INT INTO v_deactivated FROM changed;
    END IF;

    SELECT pg_catalog.count(*)::INT INTO v_remaining FROM (
      SELECT id FROM public.products WHERE company_id = p_company_id AND NOT food_only AND is_active
      UNION
      SELECT id FROM private.deletable_products(p_company_id) AS id WHERE p_mode = 'delete'
    ) s;
  END IF;

  INSERT INTO public.audit_log (company_id, table_name, record_id, action, old_data, new_data, performed_by, actor_role)
  VALUES (
    p_company_id, 'inventory_clear', pg_catalog.gen_random_uuid()::TEXT, 'UPDATE', NULL,
    pg_catalog.jsonb_build_object('mode', p_mode, 'deleted', v_deleted, 'deactivated', v_deactivated, 'reactivated', v_reactivated),
    auth.uid(), 'master_admin'
  );

  RETURN pg_catalog.jsonb_build_object('deleted', v_deleted, 'deactivated', v_deactivated, 'reactivated', v_reactivated, 'remaining', v_remaining);
END;
$$;

REVOKE ALL ON FUNCTION public.clear_inventory(UUID, TEXT, TEXT, INT) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.clear_inventory(UUID, TEXT, TEXT, INT) TO authenticated;
