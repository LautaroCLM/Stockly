-- ============================================================================
-- MIGRACIÓN: MÓDULO COMIDAS Y MOSTRADOR (tablas, permiso y promos de cocina)
--
-- Venta rápida de mostrador (para llevar) con comanda a cocina:
--   * Combos de productos del inventario (ej. "Placer + alfajor"): al vender se descuenta
--     cada componente y se cobra el precio propio del combo.
--   * Promos de cocina ("promo asado"): productos del inventario que no controlan stock
--     (products.tracks_stock = false) y solo se venden en este módulo (products.food_only).
--   * Grupos de botones por empresa para vender rápido.
--   * food_orders: un pedido por venta, con número del día, nombre y aclaraciones.
-- Acceso: módulo 'comidas' (empleado: sin acceso por defecto; el admin siempre opera).
-- La venta en sí la registra process_sale (migración siguiente).
-- ============================================================================

-- ----------------------------------------------------------------------------
-- 1. PERMISO 'comidas'
-- ----------------------------------------------------------------------------
ALTER TABLE public.company_module_permissions DROP CONSTRAINT IF EXISTS company_module_permissions_module_check;
ALTER TABLE public.company_module_permissions ADD CONSTRAINT company_module_permissions_module_check CHECK (module IN (
  'compras', 'finanzas', 'gastos', 'cobros_pagos', 'informes', 'maquinas', 'personal', 'fichaje',
  'productos', 'caja', 'clientes', 'proveedores', 'anular_ventas', 'documentos', 'precios', 'facturacion', 'comidas'
));

-- ----------------------------------------------------------------------------
-- 2. MARCAS EN PRODUCTOS
-- ----------------------------------------------------------------------------
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS tracks_stock BOOLEAN NOT NULL DEFAULT true;
ALTER TABLE public.products ADD COLUMN IF NOT EXISTS food_only BOOLEAN NOT NULL DEFAULT false;
COMMENT ON COLUMN public.products.tracks_stock IS
  'false: vender no descuenta ni exige stock (promos de cocina que se preparan a pedido).';
COMMENT ON COLUMN public.products.food_only IS
  'true: el producto solo se vende desde el módulo Comidas (no aparece en el inventario ni en el cobro común).';

-- ----------------------------------------------------------------------------
-- 3. TABLAS
-- ----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.food_combos (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (name = btrim(name) AND length(name) BETWEEN 1 AND 100),
  price NUMERIC(14, 2) NOT NULL CHECK (price >= 0 AND scale(price) <= 2),
  in_kitchen BOOLEAN NOT NULL DEFAULT false,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_food_combos_company_id UNIQUE (company_id, id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_food_combos_name ON public.food_combos (company_id, lower(btrim(name)));

CREATE TABLE IF NOT EXISTS public.food_combo_items (
  company_id UUID NOT NULL,
  combo_id UUID NOT NULL,
  product_id UUID NOT NULL,
  quantity NUMERIC(12, 2) NOT NULL CHECK (quantity > 0 AND scale(quantity) <= 2),
  PRIMARY KEY (combo_id, product_id),
  CONSTRAINT fk_food_combo_items_combo FOREIGN KEY (company_id, combo_id)
    REFERENCES public.food_combos (company_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_food_combo_items_product FOREIGN KEY (company_id, product_id)
    REFERENCES public.products (company_id, id) ON DELETE RESTRICT
);

CREATE TABLE IF NOT EXISTS public.food_groups (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL REFERENCES public.companies(id) ON DELETE RESTRICT,
  name TEXT NOT NULL CHECK (name = btrim(name) AND length(name) BETWEEN 1 AND 40),
  position INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_food_groups_company_id UNIQUE (company_id, id)
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_food_groups_name ON public.food_groups (company_id, lower(btrim(name)));

CREATE TABLE IF NOT EXISTS public.food_group_buttons (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  group_id UUID NOT NULL,
  product_id UUID,
  combo_id UUID,
  position INTEGER NOT NULL DEFAULT 0,
  CONSTRAINT chk_food_button_one_target CHECK ((product_id IS NULL) <> (combo_id IS NULL)),
  CONSTRAINT fk_food_buttons_group FOREIGN KEY (company_id, group_id)
    REFERENCES public.food_groups (company_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_food_buttons_product FOREIGN KEY (company_id, product_id)
    REFERENCES public.products (company_id, id) ON DELETE CASCADE,
  CONSTRAINT fk_food_buttons_combo FOREIGN KEY (company_id, combo_id)
    REFERENCES public.food_combos (company_id, id) ON DELETE CASCADE
);
CREATE UNIQUE INDEX IF NOT EXISTS uq_food_buttons_product ON public.food_group_buttons (group_id, product_id) WHERE product_id IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS uq_food_buttons_combo ON public.food_group_buttons (group_id, combo_id) WHERE combo_id IS NOT NULL;

-- Productos que se preparan en cocina (sale en la comanda)
CREATE TABLE IF NOT EXISTS public.food_kitchen_products (
  company_id UUID NOT NULL,
  product_id UUID NOT NULL,
  PRIMARY KEY (company_id, product_id),
  CONSTRAINT fk_food_kitchen_product FOREIGN KEY (company_id, product_id)
    REFERENCES public.products (company_id, id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS public.food_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID NOT NULL,
  sale_id UUID NOT NULL,
  order_date DATE NOT NULL,
  order_number INTEGER NOT NULL CHECK (order_number > 0),
  customer_name TEXT CHECK (customer_name IS NULL OR length(customer_name) <= 80),
  notes TEXT CHECK (notes IS NULL OR length(notes) <= 300),
  lines JSONB NOT NULL DEFAULT '[]'::jsonb CHECK (jsonb_typeof(lines) = 'array' AND jsonb_array_length(lines) <= 100),
  created_by UUID NOT NULL REFERENCES auth.users(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT uq_food_orders_sale UNIQUE (sale_id),
  CONSTRAINT uq_food_orders_number UNIQUE (company_id, order_date, order_number),
  CONSTRAINT fk_food_orders_sale FOREIGN KEY (company_id, sale_id)
    REFERENCES public.sales (company_id, id) ON DELETE RESTRICT
);

ALTER TABLE public.sale_items ADD COLUMN IF NOT EXISTS combo_id UUID;
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_sale_items_combo') THEN
    ALTER TABLE public.sale_items ADD CONSTRAINT fk_sale_items_combo FOREIGN KEY (company_id, combo_id)
      REFERENCES public.food_combos (company_id, id) ON DELETE RESTRICT;
  END IF;
END;
$$;

CREATE INDEX IF NOT EXISTS idx_food_buttons_group ON public.food_group_buttons (company_id, group_id, position);
CREATE INDEX IF NOT EXISTS idx_food_orders_company_date ON public.food_orders (company_id, order_date DESC, order_number DESC);

DROP TRIGGER IF EXISTS tr_food_combos_updated_at ON public.food_combos;
CREATE TRIGGER tr_food_combos_updated_at BEFORE UPDATE ON public.food_combos
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();
DROP TRIGGER IF EXISTS tr_food_groups_updated_at ON public.food_groups;
CREATE TRIGGER tr_food_groups_updated_at BEFORE UPDATE ON public.food_groups
  FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ----------------------------------------------------------------------------
-- 4. RLS: leer con 'comidas' (ver), escribir con 'comidas' (operar); pedidos solo por RPC
-- ----------------------------------------------------------------------------
ALTER TABLE public.food_combos ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_combo_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_groups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_group_buttons ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_kitchen_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_orders ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['food_combos', 'food_combo_items', 'food_groups', 'food_group_buttons', 'food_kitchen_products']
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_select', t);
    EXECUTE format($p$CREATE POLICY %I ON public.%I FOR SELECT TO authenticated
      USING (company_id IN (SELECT private.my_active_company_ids()) AND private.has_module_level(company_id, ARRAY['comidas'], 'view'))$p$,
      t || '_select', t);
    EXECUTE format('DROP POLICY IF EXISTS %I ON public.%I', t || '_write', t);
    EXECUTE format($p$CREATE POLICY %I ON public.%I FOR ALL TO authenticated
      USING (company_id IN (SELECT private.my_active_company_ids()) AND private.has_module_level(company_id, ARRAY['comidas'], 'operate'))
      WITH CHECK (company_id IN (SELECT private.my_active_company_ids()) AND private.has_module_level(company_id, ARRAY['comidas'], 'operate'))$p$,
      t || '_write', t);
    EXECUTE format('REVOKE ALL ON public.%I FROM PUBLIC, anon, authenticated', t);
    EXECUTE format('GRANT SELECT, INSERT, UPDATE, DELETE ON public.%I TO authenticated', t);
  END LOOP;
END;
$$;

DROP POLICY IF EXISTS food_orders_select ON public.food_orders;
CREATE POLICY food_orders_select ON public.food_orders FOR SELECT TO authenticated
  USING (company_id IN (SELECT private.my_active_company_ids()) AND private.has_module_level(company_id, ARRAY['comidas'], 'view'));
REVOKE ALL ON public.food_orders FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.food_orders TO authenticated;

-- ----------------------------------------------------------------------------
-- 5. PROMOS DE COCINA: productos que no controlan stock y solo se venden en el módulo
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.create_food_product(
  p_company_id UUID,
  p_name TEXT,
  p_price NUMERIC,
  p_in_kitchen BOOLEAN DEFAULT true
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name TEXT := pg_catalog.btrim(COALESCE(p_name, ''));
  v_id UUID;
BEGIN
  PERFORM private.assert_module_access(p_company_id, ARRAY['comidas'], 'operate');
  IF v_name = '' OR pg_catalog.length(v_name) > 100 THEN
    RAISE EXCEPTION 'Escribí un nombre de hasta 100 caracteres.';
  END IF;
  IF p_price IS NULL OR p_price < 0 OR pg_catalog.scale(p_price) > 2 THEN
    RAISE EXCEPTION 'El precio no es válido.';
  END IF;

  INSERT INTO public.products (company_id, sku, name, unit, selling_price, tracks_stock, food_only)
  VALUES (
    p_company_id,
    'PROMO-' || pg_catalog.upper(pg_catalog.substr(pg_catalog.replace(gen_random_uuid()::TEXT, '-', ''), 1, 8)),
    v_name, 'unidad', p_price, false, true
  ) RETURNING id INTO v_id;

  IF COALESCE(p_in_kitchen, false) THEN
    INSERT INTO public.food_kitchen_products (company_id, product_id) VALUES (p_company_id, v_id);
  END IF;
  RETURN v_id;
END;
$$;

CREATE OR REPLACE FUNCTION public.update_food_product(
  p_company_id UUID,
  p_product_id UUID,
  p_name TEXT,
  p_price NUMERIC,
  p_is_active BOOLEAN
)
RETURNS VOID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_name TEXT := pg_catalog.btrim(COALESCE(p_name, ''));
BEGIN
  PERFORM private.assert_module_access(p_company_id, ARRAY['comidas'], 'operate');
  IF v_name = '' OR pg_catalog.length(v_name) > 100 THEN
    RAISE EXCEPTION 'Escribí un nombre de hasta 100 caracteres.';
  END IF;
  IF p_price IS NULL OR p_price < 0 OR pg_catalog.scale(p_price) > 2 THEN
    RAISE EXCEPTION 'El precio no es válido.';
  END IF;
  UPDATE public.products
  SET name = v_name, selling_price = p_price, is_active = COALESCE(p_is_active, is_active)
  WHERE id = p_product_id AND company_id = p_company_id AND food_only;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'La promo no existe o no es una promo de cocina.';
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.create_food_product(UUID, TEXT, NUMERIC, BOOLEAN) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.update_food_product(UUID, UUID, TEXT, NUMERIC, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.create_food_product(UUID, TEXT, NUMERIC, BOOLEAN) TO authenticated;
GRANT EXECUTE ON FUNCTION public.update_food_product(UUID, UUID, TEXT, NUMERIC, BOOLEAN) TO authenticated;
