-- ============================================================================
-- MIGRACIÓN: MÓDULO COMIDAS — VENTA, ANULACIÓN Y DEVOLUCIÓN
--
--   * process_sale acepta líneas de combo {combo_id, quantity}: el precio sale de la base,
--     la línea se guarda con el nombre del combo y se descuenta el stock de cada componente.
--   * Los productos con tracks_stock = false (promos de cocina) se venden sin tocar stock.
--   * cancel_sale repone exactamente lo que descontó la venta (productos y componentes).
--   * process_sale_return no repone stock de productos que no lo controlan.
--   * get/set_module_permissions incluyen 'comidas' y también 'facturacion' (faltaba en la lista).
--   * process_food_sale: la venta de comidas con su pedido, en una sola transacción.
-- ============================================================================

CREATE OR REPLACE FUNCTION public.set_module_permissions(p_company_id uuid, p_levels jsonb)
 RETURNS integer
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_item RECORD;
  v_level TEXT;
  v_count INTEGER := 0;
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  PERFORM private.assert_company_role(p_company_id, 'master_admin');

  IF p_levels IS NULL OR pg_catalog.jsonb_typeof(p_levels) <> 'object' THEN
    RAISE EXCEPTION 'Los permisos deben indicarse como un objeto {módulo: nivel}.';
  END IF;

  FOR v_item IN SELECT e.key AS module, e.value AS level FROM pg_catalog.jsonb_each(p_levels) AS e LOOP
    IF v_item.module NOT IN (
      'compras', 'finanzas', 'gastos', 'cobros_pagos', 'informes', 'maquinas', 'personal', 'fichaje',
      'productos', 'caja', 'clientes', 'proveedores', 'anular_ventas', 'documentos', 'precios', 'facturacion', 'comidas'
    ) THEN
      RAISE EXCEPTION 'Módulo inválido: %.', v_item.module;
    END IF;
    IF pg_catalog.jsonb_typeof(v_item.level) <> 'string' OR (v_item.level #>> '{}') NOT IN ('none', 'view', 'operate') THEN
      RAISE EXCEPTION 'Nivel inválido para el módulo %.', v_item.module;
    END IF;
    v_level := v_item.level #>> '{}';
    IF v_item.module = 'clientes' AND v_level = 'none' THEN
      RAISE EXCEPTION 'Clientes no se puede ocultar: hace falta para vender a un cliente.';
    END IF;

    INSERT INTO public.company_module_permissions (company_id, module, employee_level, updated_by)
    VALUES (p_company_id, v_item.module, v_level, auth.uid())
    ON CONFLICT (company_id, module) DO UPDATE
      SET employee_level = EXCLUDED.employee_level, updated_by = EXCLUDED.updated_by, updated_at = now()
      WHERE public.company_module_permissions.employee_level IS DISTINCT FROM EXCLUDED.employee_level;
    v_count := v_count + 1;
  END LOOP;

  RETURN v_count;
END;
$function$;

CREATE OR REPLACE FUNCTION public.get_module_permissions(p_company_id uuid)
 RETURNS TABLE(module text, employee_level text)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
BEGIN
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;
  PERFORM private.assert_company_role(p_company_id, NULL);

  RETURN QUERY
  SELECT m.module, COALESCE(p.employee_level, private.default_module_level(m.module))
  FROM pg_catalog.unnest(ARRAY[
    'compras', 'cobros_pagos', 'gastos', 'finanzas', 'informes', 'maquinas', 'personal', 'fichaje',
    'productos', 'caja', 'clientes', 'proveedores', 'anular_ventas', 'documentos', 'precios', 'facturacion', 'comidas'
  ]) WITH ORDINALITY AS m(module, ord)
  LEFT JOIN public.company_module_permissions p ON p.company_id = p_company_id AND p.module = m.module
  ORDER BY m.ord;
END;
$function$;

CREATE OR REPLACE FUNCTION public.process_sale(
  p_company_id UUID,
  p_idempotency_key UUID,
  p_items JSONB,
  p_discount NUMERIC DEFAULT 0.00,
  p_payments JSONB DEFAULT '[]'::jsonb,
  p_notes TEXT DEFAULT NULL,
  p_customer_id UUID DEFAULT NULL,
  p_price_list_id UUID DEFAULT NULL,
  p_override_price_list BOOLEAN DEFAULT false,
  p_seller_employee_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_company_active BOOLEAN;
  v_is_admin BOOLEAN;
  v_cust_active BOOLEAN;
  v_list UUID;
  v_seller_pct NUMERIC(5, 2);
  v_canonical_json JSONB;
  v_request_hash TEXT;
  v_rec RECORD;
  v_attempts INT := 0;

  v_sorted_product_ids UUID[];
  v_lock_ids UUID[];
  v_tracks BOOLEAN;
  v_combo RECORD;
  v_comp RECORD;
  v_num_items INT;
  v_item RECORD;
  v_prod RECORD;
  v_cost NUMERIC(14, 2);

  v_subtotal NUMERIC(14, 2) := 0.00;
  v_discount NUMERIC(14, 2) := 0.00;
  v_total_amount NUMERIC(14, 2) := 0.00;
  v_total_payments NUMERIC(14, 2) := 0.00;
  v_payment RECORD;

  v_next_counter BIGINT;
  v_sale_number TEXT;
  v_sale_id UUID;
  v_movement_id UUID;

  v_response_payload JSONB;
BEGIN
  -- 1. Autenticación y Parámetros Obligatorios
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION 'Usuario no autenticado.';
  END IF;

  IF p_company_id IS NULL THEN
    RAISE EXCEPTION 'El identificador de empresa (p_company_id) es obligatorio.';
  END IF;

  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'La clave de idempotencia (p_idempotency_key) es obligatoria.';
  END IF;

  IF p_items IS NULL OR pg_catalog.jsonb_typeof(p_items) <> 'array' THEN
    RAISE EXCEPTION 'El detalle de la venta (p_items) debe ser un arreglo JSON válido.';
  END IF;

  v_num_items := pg_catalog.jsonb_array_length(p_items);
  IF v_num_items = 0 THEN
    RAISE EXCEPTION 'El detalle de venta no puede estar vacío.';
  END IF;

  -- 2. Validación de Rol y Membresía Activa (empleado o master_admin)
  PERFORM private.assert_company_role(p_company_id, NULL);

  -- 2.1. Bloqueo de Empresa (FOR NO KEY UPDATE) para serializar contra desactivación concurrente
  SELECT is_active INTO v_company_active
  FROM public.companies
  WHERE id = p_company_id
  FOR NO KEY UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Empresa con ID % no encontrada.', p_company_id;
  END IF;

  IF NOT v_company_active THEN
    RAISE EXCEPTION 'La empresa se encuentra inactiva. No se admiten ventas.';
  END IF;

  -- 2.2. Revalidar rol tras adquirir el bloqueo de empresa
  PERFORM private.assert_company_role(p_company_id, NULL);
  v_is_admin := private.has_company_role(p_company_id, 'master_admin');

  -- 3. Validación de Descuentos por Rol
  v_discount := COALESCE(p_discount, 0.00);
  IF v_discount < 0.00 THEN
    RAISE EXCEPTION 'El descuento no puede ser negativo.';
  END IF;

  IF v_discount > 0.00 AND NOT v_is_admin THEN
    RAISE EXCEPTION 'Solo usuarios con rol master_admin pueden autorizar ventas con descuento.';
  END IF;

  -- 3.1. Validación de Cliente (si fue provisto p_customer_id)
  IF p_customer_id IS NOT NULL THEN
    SELECT is_active INTO v_cust_active
    FROM public.customers
    WHERE id = p_customer_id AND company_id = p_company_id;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'El cliente especificado no existe o no pertenece a esta empresa.'
        USING ERRCODE = 'P0001';
    END IF;

    IF NOT v_cust_active THEN
      RAISE EXCEPTION 'No se pueden registrar ventas asociadas a un cliente inactivo.'
        USING ERRCODE = 'P0001';
    END IF;
  END IF;

  -- 3.2. Lista de precios: la del cliente; el Master Admin puede elegir otra (o ninguna)
  IF COALESCE(p_override_price_list, false) THEN
    IF NOT v_is_admin THEN
      RAISE EXCEPTION 'Solo el Master Admin puede cambiar la lista de precios de una venta.';
    END IF;
    v_list := p_price_list_id;
  ELSIF p_customer_id IS NOT NULL THEN
    SELECT price_list_id INTO v_list FROM public.customers WHERE id = p_customer_id AND company_id = p_company_id;
  END IF;
  IF v_list IS NOT NULL AND NOT EXISTS (
    SELECT 1 FROM public.price_lists WHERE id = v_list AND company_id = p_company_id AND is_active
  ) THEN
    IF COALESCE(p_override_price_list, false) THEN
      RAISE EXCEPTION 'La lista de precios elegida no existe o está desactivada.';
    END IF;
    v_list := NULL; -- la lista del cliente se desactivó: precio normal
  END IF;

  -- 3.3. Vendedor (opcional): activo y con porcentaje; se congela el porcentaje en la venta
  IF p_seller_employee_id IS NOT NULL THEN
    v_seller_pct := private.seller_percent(p_company_id, p_seller_employee_id);
  END IF;

  -- 4. Idempotencia: Cálculo de Hash Canónico de la Petición
  -- COMPATIBILIDAD HISTÓRICA: Si p_customer_id es NULL, el JSON canónico debe mantener
  -- exactamente la estructura y claves de la tanda anterior para evitar invalidar replays históricos.
  IF p_customer_id IS NULL THEN
    v_canonical_json := pg_catalog.jsonb_build_object(
      'company_id', p_company_id,
      'discount', v_discount,
      'items', p_items,
      'payments', COALESCE(p_payments, '[]'::jsonb),
      'notes', COALESCE(p_notes, '')
    );
  ELSE
    v_canonical_json := pg_catalog.jsonb_build_object(
      'company_id', p_company_id,
      'customer_id', p_customer_id,
    'price_list_id', v_list,
      'discount', v_discount,
      'items', p_items,
      'payments', COALESCE(p_payments, '[]'::jsonb),
      'notes', COALESCE(p_notes, '')
    );
  END IF;

  v_request_hash := pg_catalog.encode(
    pg_catalog.sha256(pg_catalog.convert_to((v_canonical_json || CASE WHEN v_list IS NULL THEN '{}'::jsonb
      ELSE pg_catalog.jsonb_build_object('price_list_id', v_list) END
      || CASE WHEN p_seller_employee_id IS NULL THEN '{}'::jsonb
      ELSE pg_catalog.jsonb_build_object('seller_employee_id', p_seller_employee_id) END)::text, 'UTF8')),
    'hex'
  );

  -- Bucle de reserva/consulta de clave de idempotencia
  LOOP
    v_attempts := v_attempts + 1;
    IF v_attempts > 5 THEN
      RAISE EXCEPTION 'Fallo de concurrencia al procesar la clave de idempotencia de la venta.';
    END IF;

    SELECT id, request_hash, response_payload, expires_at INTO v_rec
    FROM public.operation_idempotency
    WHERE company_id = p_company_id
      AND created_by = v_user_id
      AND operation_type = 'sale'
      AND idempotency_key = p_idempotency_key
    FOR UPDATE;

    IF FOUND THEN
      -- Si expiró el TTL, se purga y se reintenta inserción limpia
      IF v_rec.expires_at <= pg_catalog.now() THEN
        DELETE FROM public.operation_idempotency WHERE id = v_rec.id;
        CONTINUE;
      END IF;

      -- Verificar coherencia de hash
      IF v_rec.request_hash <> v_request_hash THEN
        RAISE EXCEPTION 'Idempotency key mismatch: clave de venta reutilizada con distintos parámetros.';
      END IF;

      IF v_rec.response_payload IS NULL THEN
        RAISE EXCEPTION 'Estado inconsistente de idempotencia: venta previa en procesamiento inconcluso.';
      END IF;

      -- Retorno directo del comprobante procesado originalmente
      RETURN v_rec.response_payload;
    END IF;

    -- Intento de inserción de reserva de clave
    BEGIN
      INSERT INTO public.operation_idempotency (
        company_id,
        operation_type,
        idempotency_key,
        created_by,
        request_hash,
        response_payload,
        created_at,
        updated_at,
        expires_at
      ) VALUES (
        p_company_id,
        'sale',
        p_idempotency_key,
        v_user_id,
        v_request_hash,
        NULL,
        pg_catalog.now(),
        pg_catalog.now(),
        pg_catalog.now() + interval '24 hours'
      );
      EXIT; -- Inserción exitosa de reserva
    EXCEPTION WHEN unique_violation THEN
      CONTINUE; -- Colisión concurrente, repetir lectura FOR UPDATE
    END;
  END LOOP;

  -- 5. Validación de Ítems del Carrito y Detección de Duplicados
  -- Las líneas de "artículo varios" no tienen producto: no se bloquean ni tocan stock
  SELECT pg_catalog.array_agg((x.value->>'product_id')::UUID)
  INTO v_sorted_product_ids
  FROM pg_catalog.jsonb_array_elements(p_items) AS x
  WHERE NULLIF(x.value->>'product_id', '') IS NOT NULL;

  -- 5.0. Validación de artículos varios (descripción y precio libres, sin producto)
  FOR v_item IN
    SELECT NULLIF(pg_catalog.btrim(x.value->>'description'), '') AS description,
           (x.value->>'unit_price')::NUMERIC AS unit_price,
           (x.value->>'quantity')::NUMERIC AS quantity
    FROM pg_catalog.jsonb_array_elements(p_items) AS x
    WHERE NULLIF(x.value->>'product_id', '') IS NULL
      AND NULLIF(x.value->>'combo_id', '') IS NULL
  LOOP
    IF v_item.description IS NULL THEN
      RAISE EXCEPTION 'Cada artículo varios necesita una descripción.';
    END IF;
    IF pg_catalog.length(v_item.description) > 120 THEN
      RAISE EXCEPTION 'La descripción de un artículo varios no puede superar los 120 caracteres.';
    END IF;
    IF v_item.unit_price IS NULL OR v_item.unit_price < 0.00 OR pg_catalog.scale(v_item.unit_price) > 2 THEN
      RAISE EXCEPTION 'El precio del artículo varios "%" no es válido.', v_item.description;
    END IF;
    IF v_item.quantity IS NULL OR v_item.quantity <= 0.00 OR pg_catalog.scale(v_item.quantity) > 2 THEN
      RAISE EXCEPTION 'La cantidad del artículo varios "%" debe ser mayor a 0.', v_item.description;
    END IF;
  END LOOP;

  -- 5.0b. Combos de Comidas: activos, de esta empresa, sin repetir, con cantidad entera y componentes
  IF (SELECT pg_catalog.count(*) FROM pg_catalog.jsonb_array_elements(p_items) AS x WHERE NULLIF(x.value->>'combo_id', '') IS NOT NULL) <>
     (SELECT pg_catalog.count(DISTINCT x.value->>'combo_id') FROM pg_catalog.jsonb_array_elements(p_items) AS x WHERE NULLIF(x.value->>'combo_id', '') IS NOT NULL) THEN
    RAISE EXCEPTION 'Existen combos duplicados en el detalle de la venta.';
  END IF;
  FOR v_item IN
    SELECT (x.value->>'combo_id')::UUID AS combo_id, (x.value->>'quantity')::NUMERIC AS quantity
    FROM pg_catalog.jsonb_array_elements(p_items) AS x
    WHERE NULLIF(x.value->>'combo_id', '') IS NOT NULL
  LOOP
    SELECT c.name, c.is_active INTO v_combo
    FROM public.food_combos c WHERE c.id = v_item.combo_id AND c.company_id = p_company_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Uno de los combos no existe en esta empresa.';
    END IF;
    IF NOT v_combo.is_active THEN
      RAISE EXCEPTION 'El combo "%" está desactivado y no puede ser vendido.', v_combo.name;
    END IF;
    IF v_item.quantity IS NULL OR v_item.quantity <= 0.00 OR v_item.quantity <> pg_catalog.round(v_item.quantity, 0) THEN
      RAISE EXCEPTION 'La cantidad del combo "%" debe ser un número entero mayor a 0.', v_combo.name;
    END IF;
    IF NOT EXISTS (SELECT 1 FROM public.food_combo_items ci WHERE ci.combo_id = v_item.combo_id AND ci.company_id = p_company_id) THEN
      RAISE EXCEPTION 'El combo "%" no tiene productos.', v_combo.name;
    END IF;
  END LOOP;

  SELECT COALESCE(pg_catalog.array_agg(DISTINCT id), '{}'::UUID[]) INTO v_lock_ids
  FROM (
    SELECT pid AS id FROM pg_catalog.unnest(COALESCE(v_sorted_product_ids, '{}'::UUID[])) AS pid
    UNION
    SELECT ci.product_id
    FROM public.food_combo_items ci
    WHERE ci.company_id = p_company_id
      AND ci.combo_id IN (
        SELECT (x.value->>'combo_id')::UUID FROM pg_catalog.jsonb_array_elements(p_items) AS x
        WHERE NULLIF(x.value->>'combo_id', '') IS NOT NULL
      )
  ) ids;

  IF (SELECT pg_catalog.count(*) FROM pg_catalog.unnest(v_sorted_product_ids)) <>
     (SELECT pg_catalog.count(DISTINCT x) FROM pg_catalog.unnest(v_sorted_product_ids) x) THEN
    RAISE EXCEPTION 'Existen productos duplicados en el detalle de la venta.';
  END IF;

  -- 5.1. Bloqueo determinístico canónico de productos (ORDER BY id ASC FOR UPDATE)
  PERFORM 1
  FROM public.products p
  WHERE p.id = ANY(v_lock_ids)
    AND p.company_id = p_company_id
  ORDER BY p.id ASC
  FOR UPDATE;

  -- Verificar que todos los productos existan y pertenezcan a la empresa
  IF (
    SELECT pg_catalog.count(*)
    FROM public.products p
    WHERE p.id = ANY(v_sorted_product_ids)
      AND p.company_id = p_company_id
  ) <> COALESCE(pg_catalog.cardinality(v_sorted_product_ids), 0) THEN
    RAISE EXCEPTION 'Uno o más productos del detalle no pertenecen a esta empresa o no existen.';
  END IF;

  -- Verificar que ningún producto esté inactivo
  FOR v_prod IN
    SELECT p.id, p.name, p.is_active, p.selling_price
    FROM public.products p
    WHERE p.id = ANY(v_sorted_product_ids)
    ORDER BY p.id ASC
  LOOP
    IF NOT v_prod.is_active THEN
      RAISE EXCEPTION 'El producto "%" está inactivo y no puede ser vendido.', v_prod.name;
    END IF;
  END LOOP;

  -- 6. Cálculo del Subtotal con Precios Autoritativos de PostgreSQL (varios: precio escrito en la venta)
  FOR v_item IN
    SELECT NULLIF(x.value->>'product_id', '')::UUID AS product_id,
           NULLIF(x.value->>'combo_id', '')::UUID AS combo_id,
           (x.value->>'quantity')::NUMERIC AS quantity,
           (x.value->>'unit_price')::NUMERIC AS unit_price
    FROM pg_catalog.jsonb_array_elements(p_items) AS x
  LOOP
    IF v_item.quantity IS NULL OR v_item.quantity <= 0.00 THEN
      RAISE EXCEPTION 'La cantidad debe ser mayor a 0 para cada producto.';
    END IF;

    IF v_item.product_id IS NULL AND v_item.combo_id IS NOT NULL THEN
      SELECT c.price INTO v_item.unit_price FROM public.food_combos c WHERE c.id = v_item.combo_id AND c.company_id = p_company_id;
      v_subtotal := v_subtotal + pg_catalog.round(v_item.unit_price * v_item.quantity, 2);
      CONTINUE;
    END IF;

    IF v_item.product_id IS NULL THEN
      v_subtotal := v_subtotal + pg_catalog.round(v_item.unit_price * v_item.quantity, 2);
      CONTINUE;
    END IF;

    SELECT private.price_for(p_company_id, v_list, v_item.product_id) INTO v_prod.selling_price;

    v_subtotal := v_subtotal + pg_catalog.round(v_prod.selling_price * v_item.quantity, 2);
  END LOOP;

  IF v_discount > v_subtotal THEN
    RAISE EXCEPTION 'El descuento (% ARS) no puede superar el subtotal de la venta (% ARS).', v_discount, v_subtotal;
  END IF;

  v_total_amount := v_subtotal - v_discount;

  -- 7. Validación de Medios de Pago
  IF v_total_amount = 0.00 THEN
    IF NOT v_is_admin THEN
      RAISE EXCEPTION 'Ventas con total $0.00 requieren autorización de master_admin.';
    END IF;
  ELSE
    IF p_payments IS NOT NULL AND pg_catalog.jsonb_array_length(p_payments) > 0 THEN
      FOR v_payment IN
        SELECT (y.value->>'method')::TEXT AS method,
               (y.value->>'amount')::NUMERIC AS amount
        FROM pg_catalog.jsonb_array_elements(p_payments) AS y
      LOOP
        IF v_payment.amount IS NULL OR v_payment.amount <= 0.00 THEN
          RAISE EXCEPTION 'El importe de cada medio de pago debe ser mayor a 0.';
        END IF;

        IF v_payment.method NOT IN ('efectivo', 'transferencia', 'debito', 'credito', 'cheque', 'courtesy', 'cuenta_corriente') THEN
          RAISE EXCEPTION 'Medio de pago inválido: %.', v_payment.method;
        END IF;

        v_total_payments := v_total_payments + v_payment.amount;
      END LOOP;

      IF p_customer_id IS NULL AND EXISTS (
        SELECT 1 FROM pg_catalog.jsonb_array_elements(p_payments) AS cc
        WHERE cc.value->>'method' = 'cuenta_corriente'
      ) THEN
        RAISE EXCEPTION 'Para vender en cuenta corriente hay que elegir un cliente.';
      END IF;

      IF v_total_payments <> v_total_amount THEN
        RAISE EXCEPTION 'La suma de los pagos (% ARS) no coincide con el total de la venta (% ARS).', v_total_payments, v_total_amount;
      END IF;
    ELSE
      RAISE EXCEPTION 'Debe registrar al menos un medio de pago que cubra el total de la venta.';
    END IF;
  END IF;

  -- 8. Numeración Correlativa Interna Segura (company_counters FOR UPDATE)
  SELECT last_value + 1 INTO v_next_counter
  FROM public.company_counters
  WHERE company_id = p_company_id AND kind = 'sale'
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Contador transaccional de ventas no inicializado para esta empresa.';
  END IF;

  UPDATE public.company_counters
  SET last_value = v_next_counter,
      updated_at = pg_catalog.now()
  WHERE company_id = p_company_id AND kind = 'sale';

  v_sale_number := 'VTA-' || pg_catalog.lpad(v_next_counter::text, 8, '0');

  -- 9. Inserción de la Cabecera de Venta (con customer_id asociado si fue indicado)
  INSERT INTO public.sales (
    company_id,
    sale_number,
    customer_id,
    price_list_id,
    seller_employee_id,
    seller_commission_percent,
    status,
    subtotal,
    discount,
    total_amount,
    payments,
    notes,
    created_by,
    created_at
  ) VALUES (
    p_company_id,
    v_sale_number,
    p_customer_id,
    v_list,
    p_seller_employee_id,
    v_seller_pct,
    'completed',
    v_subtotal,
    v_discount,
    v_total_amount,
    COALESCE(p_payments, '[]'::jsonb),
    p_notes,
    v_user_id,
    pg_catalog.now()
  ) RETURNING id INTO v_sale_id;

  -- 10. Inserción de Líneas de Venta, Movimientos y Costos Congelados
  FOR v_item IN
    SELECT NULLIF(x.value->>'product_id', '')::UUID AS product_id,
           NULLIF(x.value->>'combo_id', '')::UUID AS combo_id,
           (x.value->>'quantity')::NUMERIC AS quantity,
           NULLIF(pg_catalog.btrim(x.value->>'description'), '') AS description,
           (x.value->>'unit_price')::NUMERIC AS unit_price
    FROM pg_catalog.jsonb_array_elements(p_items) AS x
  LOOP
    -- 10.00. Combo: una línea con el precio del combo y un descuento de stock por cada componente
    IF v_item.product_id IS NULL AND v_item.combo_id IS NOT NULL THEN
      SELECT c.name, c.price INTO v_combo FROM public.food_combos c WHERE c.id = v_item.combo_id AND c.company_id = p_company_id;
      INSERT INTO public.sale_items (company_id, sale_id, product_id, description, quantity, unit_price, subtotal, combo_id)
      VALUES (p_company_id, v_sale_id, NULL, v_combo.name, v_item.quantity, v_combo.price,
              pg_catalog.round(v_combo.price * v_item.quantity, 2), v_item.combo_id);

      FOR v_comp IN
        SELECT ci.product_id, ci.quantity * v_item.quantity AS quantity
        FROM public.food_combo_items ci
        JOIN public.products pr ON pr.id = ci.product_id AND pr.company_id = ci.company_id
        WHERE ci.combo_id = v_item.combo_id AND ci.company_id = p_company_id AND pr.tracks_stock
        ORDER BY ci.product_id
      LOOP
        SELECT cost_price INTO v_cost FROM public.product_costs
        WHERE product_id = v_comp.product_id AND company_id = p_company_id;

        INSERT INTO public.stock_movements (
          company_id, product_id, direction, reason, quantity, reference_sale_id, reference_doc, notes, created_by
        ) VALUES (
          p_company_id, v_comp.product_id, 'decrease', 'sale', v_comp.quantity, v_sale_id, v_sale_number,
          'Venta ' || v_sale_number || ' (combo ' || v_combo.name || ')', v_user_id
        ) RETURNING id INTO v_movement_id;

        INSERT INTO public.movement_costs (company_id, movement_id, unit_cost, total_cost)
        VALUES (p_company_id, v_movement_id, COALESCE(v_cost, 0.00),
                pg_catalog.round(COALESCE(v_cost, 0.00) * v_comp.quantity, 2));
      END LOOP;
      CONTINUE;
    END IF;
    -- 10.0. Artículo varios: solo la línea de venta (sin stock ni costo)
    IF v_item.product_id IS NULL THEN
      INSERT INTO public.sale_items (company_id, sale_id, product_id, description, quantity, unit_price, subtotal)
      VALUES (p_company_id, v_sale_id, NULL, v_item.description, v_item.quantity, v_item.unit_price,
              pg_catalog.round(v_item.unit_price * v_item.quantity, 2));
      CONTINUE;
    END IF;
    SELECT private.price_for(p_company_id, v_list, v_item.product_id) INTO v_prod.selling_price;

    SELECT cost_price INTO v_cost
    FROM public.product_costs
    WHERE product_id = v_item.product_id AND company_id = p_company_id;

    -- 10.1. Registro en sale_items
    INSERT INTO public.sale_items (
      company_id,
      sale_id,
      product_id,
      quantity,
      unit_price,
      subtotal
    ) VALUES (
      p_company_id,
      v_sale_id,
      v_item.product_id,
      v_item.quantity,
      v_prod.selling_price,
      pg_catalog.round(v_prod.selling_price * v_item.quantity, 2)
    );

    -- 10.2. Registro en stock_movements (descuenta stock en sync_product_stock).
    -- Las promos de cocina (tracks_stock = false) se venden sin tocar stock.
    SELECT tracks_stock INTO v_tracks FROM public.products WHERE id = v_item.product_id AND company_id = p_company_id;
    IF NOT v_tracks THEN
      CONTINUE;
    END IF;
    INSERT INTO public.stock_movements (
      company_id,
      product_id,
      direction,
      reason,
      quantity,
      reference_sale_id,
      reference_doc,
      notes,
      created_by
    ) VALUES (
      p_company_id,
      v_item.product_id,
      'decrease',
      'sale',
      v_item.quantity,
      v_sale_id,
      v_sale_number,
      'Venta ' || v_sale_number,
      v_user_id
    ) RETURNING id INTO v_movement_id;

    -- 10.3. Congelar costo histórico en movement_costs
    INSERT INTO public.movement_costs (
      company_id,
      movement_id,
      unit_cost,
      total_cost
    ) VALUES (
      p_company_id,
      v_movement_id,
      COALESCE(v_cost, 0.00),
      pg_catalog.round(COALESCE(v_cost, 0.00) * v_item.quantity, 2)
    );
  END LOOP;

  -- 11. Generar Payload de Respuesta y Asentar en operation_idempotency
  v_response_payload := pg_catalog.jsonb_build_object(
    'success', true,
    'sale_id', v_sale_id,
    'sale_number', v_sale_number,
    'company_id', p_company_id,
    'customer_id', p_customer_id,
    'seller_employee_id', p_seller_employee_id,
    'subtotal', v_subtotal,
    'discount', v_discount,
    'total_amount', v_total_amount,
    'status', 'completed',
    'created_at', pg_catalog.now()
  );

  UPDATE public.operation_idempotency
  SET response_payload = v_response_payload,
      updated_at = pg_catalog.now()
  WHERE company_id = p_company_id
    AND created_by = v_user_id
    AND operation_type = 'sale'
    AND idempotency_key = p_idempotency_key;

  RETURN v_response_payload;
END;
$$;

CREATE OR REPLACE FUNCTION public.cancel_sale(p_company_id uuid, p_sale_id uuid, p_reason text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
DECLARE
  v_user_id UUID := auth.uid();
  v_reason TEXT;
  v_sale RECORD;
  v_item RECORD;
  v_movement_id UUID;
  v_now TIMESTAMPTZ := pg_catalog.now();
BEGIN
  v_reason := private.prepare_document_cancellation(p_company_id, p_sale_id, p_reason, 'anular_ventas');

  SELECT id, sale_number, status, cancelled_at, total_amount INTO v_sale
  FROM public.sales
  WHERE id = p_sale_id AND company_id = p_company_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venta no encontrada en esta empresa.';
  END IF;

  -- Reintento de una anulación ya confirmada: sin efectos
  IF v_sale.status = 'cancelled' THEN
    RETURN pg_catalog.jsonb_build_object(
      'sale_id', v_sale.id, 'sale_number', v_sale.sale_number, 'status', 'cancelled',
      'cancelled_at', v_sale.cancelled_at, 'already_cancelled', true
    );
  END IF;

  IF EXISTS (SELECT 1 FROM public.sale_returns sr WHERE sr.company_id = p_company_id AND sr.sale_id = p_sale_id) THEN
    RAISE EXCEPTION 'La venta % ya tiene devoluciones: para devolver el resto, registrá otra devolución.', v_sale.sale_number;
  END IF;

  -- Bloqueo canónico de productos antes de insertar movimientos
  PERFORM 1
  FROM public.products p
  WHERE p.company_id = p_company_id
    AND p.id IN (
      SELECT sm.product_id FROM public.stock_movements sm
      WHERE sm.reference_sale_id = p_sale_id AND sm.company_id = p_company_id AND sm.reason = 'sale'
    )
  ORDER BY p.id
  FOR UPDATE;

  -- Reposición de stock al costo congelado de la venta original
  FOR v_item IN
    -- Se repone lo que la venta descontó (productos, componentes de combos); las promos de cocina y los varios no mueven stock
    SELECT sm.product_id, sm.quantity, COALESCE(mc.unit_cost, 0.00) AS unit_cost
    FROM public.stock_movements sm
    LEFT JOIN public.movement_costs mc
      ON mc.company_id = sm.company_id AND mc.movement_id = sm.id
    WHERE sm.reference_sale_id = p_sale_id AND sm.company_id = p_company_id AND sm.reason = 'sale'
    ORDER BY sm.product_id, sm.id
  LOOP
    INSERT INTO public.stock_movements (
      company_id, product_id, direction, reason, quantity, reference_sale_id, reference_doc, notes, created_by
    ) VALUES (
      p_company_id, v_item.product_id, 'increase', 'cancellation', v_item.quantity, p_sale_id,
      v_sale.sale_number, 'Anulación ' || v_sale.sale_number, v_user_id
    ) RETURNING id INTO v_movement_id;

    INSERT INTO public.movement_costs (company_id, movement_id, unit_cost, total_cost)
    VALUES (p_company_id, v_movement_id, v_item.unit_cost, pg_catalog.round(v_item.unit_cost * v_item.quantity, 2));
  END LOOP;

  UPDATE public.sales
  SET status = 'cancelled', cancelled_at = v_now, cancelled_by = v_user_id, cancel_reason = v_reason
  WHERE id = p_sale_id AND company_id = p_company_id;

  INSERT INTO public.audit_log (
    company_id, table_name, record_id, action, old_data, new_data, performed_by, actor_role
  ) VALUES (
    p_company_id, 'sales', p_sale_id::TEXT, 'UPDATE',
    pg_catalog.jsonb_build_object('status', 'completed'),
    pg_catalog.jsonb_build_object('status', 'cancelled', 'reason', v_reason, 'total_amount', v_sale.total_amount),
    v_user_id, 'master_admin'
  );

  RETURN pg_catalog.jsonb_build_object(
    'sale_id', p_sale_id, 'sale_number', v_sale.sale_number, 'status', 'cancelled',
    'cancelled_at', v_now, 'already_cancelled', false
  );
END;
$function$;

CREATE OR REPLACE FUNCTION public.process_sale_return(
  p_company_id UUID,
  p_sale_id UUID,
  p_items JSONB,
  p_reason TEXT,
  p_idempotency_key UUID
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_user_id UUID := auth.uid();
  v_reason TEXT;
  v_sale RECORD;
  v_existing RECORD;
  v_session_id UUID;
  v_item RECORD;
  v_line RECORD;
  v_returned NUMERIC(12, 2);
  v_amount NUMERIC(14, 2);
  v_total NUMERIC(14, 2) := 0.00;
  v_counter BIGINT;
  v_number TEXT;
  v_return_id UUID;
  v_movement_id UUID;
  v_lines INT;
BEGIN
  IF p_idempotency_key IS NULL THEN
    RAISE EXCEPTION 'Falta la clave de la operación.';
  END IF;

  -- Permiso, empresa activa (con bloqueo) y motivo obligatorio
  v_reason := private.prepare_document_cancellation(p_company_id, p_sale_id, p_reason, 'anular_ventas');

  -- Reintento de una devolución ya registrada: devuelve el mismo resultado
  SELECT id, return_number, refund_amount INTO v_existing
  FROM public.sale_returns
  WHERE company_id = p_company_id AND idempotency_key = p_idempotency_key;
  IF FOUND THEN
    RETURN pg_catalog.jsonb_build_object('return_id', v_existing.id, 'return_number', v_existing.return_number,
      'refund_amount', v_existing.refund_amount, 'already_registered', true);
  END IF;

  SELECT id, sale_number, status, subtotal, total_amount, payments INTO v_sale
  FROM public.sales
  WHERE id = p_sale_id AND company_id = p_company_id
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Venta no encontrada en esta empresa.';
  END IF;
  IF v_sale.status <> 'completed' THEN
    RAISE EXCEPTION 'La venta % está anulada: no admite devoluciones.', v_sale.sale_number;
  END IF;
  IF EXISTS (
    SELECT 1 FROM pg_catalog.jsonb_array_elements(v_sale.payments) AS p(value)
    WHERE p.value ->> 'method' = 'cuenta_corriente'
  ) THEN
    RAISE EXCEPTION 'La venta % se cargó a cuenta corriente: anulala o ajustá la cuenta del cliente.', v_sale.sale_number;
  END IF;

  SELECT cs.id INTO v_session_id
  FROM public.cash_sessions cs
  WHERE cs.company_id = p_company_id AND cs.status = 'open';
  IF v_session_id IS NULL THEN
    RAISE EXCEPTION 'Abrí la caja para devolver el efectivo al cliente.';
  END IF;

  IF p_items IS NULL OR pg_catalog.jsonb_typeof(p_items) <> 'array' OR pg_catalog.jsonb_array_length(p_items) = 0 THEN
    RAISE EXCEPTION 'Elegí al menos un producto para devolver.';
  END IF;
  SELECT COUNT(*), COUNT(DISTINCT x.value ->> 'sale_item_id') INTO v_lines, v_counter
  FROM pg_catalog.jsonb_array_elements(p_items) AS x;
  IF v_lines <> v_counter THEN
    RAISE EXCEPTION 'Hay líneas repetidas en la devolución.';
  END IF;

  -- Productos bloqueados en orden canónico antes de mover stock
  PERFORM 1 FROM public.products pr
  WHERE pr.company_id = p_company_id
    AND pr.id IN (
      SELECT si.product_id FROM public.sale_items si
      WHERE si.company_id = p_company_id AND si.sale_id = p_sale_id AND si.product_id IS NOT NULL
    )
  ORDER BY pr.id
  FOR UPDATE;

  -- Número correlativo DEV-xxxxxxxx
  INSERT INTO public.company_counters (company_id, kind, last_value)
  VALUES (p_company_id, 'sale_return', 1)
  ON CONFLICT (company_id, kind) DO UPDATE SET last_value = public.company_counters.last_value + 1, updated_at = pg_catalog.now()
  RETURNING last_value INTO v_counter;
  v_number := 'DEV-' || pg_catalog.lpad(v_counter::TEXT, 8, '0');

  INSERT INTO public.sale_returns (company_id, sale_id, return_number, reason, refund_amount, cash_session_id, idempotency_key, created_by)
  VALUES (p_company_id, p_sale_id, v_number, v_reason, 0.00, v_session_id, p_idempotency_key, v_user_id)
  RETURNING id INTO v_return_id;

  FOR v_item IN
    SELECT (x.value ->> 'sale_item_id')::UUID AS sale_item_id, (x.value ->> 'quantity')::NUMERIC AS quantity
    FROM pg_catalog.jsonb_array_elements(p_items) AS x
  LOOP
    SELECT si.id, si.product_id, si.description, si.quantity, si.subtotal INTO v_line
    FROM public.sale_items si
    WHERE si.id = v_item.sale_item_id AND si.sale_id = p_sale_id AND si.company_id = p_company_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Una de las líneas no pertenece a la venta %.', v_sale.sale_number;
    END IF;
    IF v_item.quantity IS NULL OR v_item.quantity <= 0.00 OR pg_catalog.scale(v_item.quantity) > 2 THEN
      RAISE EXCEPTION 'La cantidad a devolver debe ser mayor a 0.';
    END IF;

    SELECT COALESCE(SUM(ri.quantity), 0.00) INTO v_returned
    FROM public.sale_return_items ri
    WHERE ri.company_id = p_company_id AND ri.sale_item_id = v_line.id;
    IF v_item.quantity > v_line.quantity - v_returned THEN
      RAISE EXCEPTION 'No se pueden devolver % unidades: quedan % sin devolver de esa línea.', v_item.quantity, v_line.quantity - v_returned;
    END IF;

    -- Importe de la línea, proporcional al descuento de la venta
    v_amount := pg_catalog.round(v_line.subtotal * v_item.quantity / v_line.quantity, 2);
    IF v_sale.subtotal > 0.00 THEN
      v_amount := pg_catalog.round(v_amount * v_sale.total_amount / v_sale.subtotal, 2);
    END IF;
    v_total := v_total + v_amount;

    INSERT INTO public.sale_return_items (company_id, return_id, sale_item_id, product_id, quantity, amount)
    VALUES (p_company_id, v_return_id, v_line.id, v_line.product_id, v_item.quantity, v_amount);

    IF v_line.product_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM public.products pt WHERE pt.id = v_line.product_id AND pt.company_id = p_company_id AND pt.tracks_stock
    ) THEN
      INSERT INTO public.stock_movements (
        company_id, product_id, direction, reason, quantity, reference_sale_id, reference_doc, notes, created_by
      ) VALUES (
        p_company_id, v_line.product_id, 'increase', 'sale_return', v_item.quantity, p_sale_id,
        v_number, 'Devolución ' || v_number || ' de ' || v_sale.sale_number, v_user_id
      ) RETURNING id INTO v_movement_id;

      INSERT INTO public.movement_costs (company_id, movement_id, unit_cost, total_cost)
      SELECT p_company_id, v_movement_id, COALESCE(mc.unit_cost, 0.00),
             pg_catalog.round(COALESCE(mc.unit_cost, 0.00) * v_item.quantity, 2)
      FROM (SELECT 1) one
      LEFT JOIN public.stock_movements sm
        ON sm.company_id = p_company_id AND sm.reference_sale_id = p_sale_id
       AND sm.product_id = v_line.product_id AND sm.reason = 'sale'
      LEFT JOIN public.movement_costs mc ON mc.company_id = sm.company_id AND mc.movement_id = sm.id
      LIMIT 1;
    END IF;
  END LOOP;

  -- No se puede devolver más efectivo del que debería haber en el cajón
  IF v_total > ((private.cash_session_totals(p_company_id, v_session_id, pg_catalog.now()) ->> 'expected_amount')::NUMERIC) THEN
    RAISE EXCEPTION 'En la caja no hay efectivo suficiente para devolver % ARS. Registrá un ingreso de efectivo o devolvé menos.', v_total;
  END IF;

  UPDATE public.sale_returns SET refund_amount = v_total WHERE id = v_return_id AND company_id = p_company_id;

  INSERT INTO public.audit_log (company_id, table_name, record_id, action, old_data, new_data, performed_by, actor_role)
  VALUES (p_company_id, 'sale_returns', v_return_id::TEXT, 'INSERT', NULL,
    pg_catalog.jsonb_build_object('sale_number', v_sale.sale_number, 'return_number', v_number,
      'refund_amount', v_total, 'reason', v_reason, 'items', p_items),
    v_user_id, 'master_admin');

  RETURN pg_catalog.jsonb_build_object('return_id', v_return_id, 'return_number', v_number,
    'refund_amount', v_total, 'already_registered', false);
END;
$$;

-- ----------------------------------------------------------------------------
-- VENTA DE COMIDAS: process_sale + pedido (número del día, nombre, aclaraciones), en una transacción
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.process_food_sale(
  p_company_id UUID,
  p_idempotency_key UUID,
  p_items JSONB,
  p_payments JSONB,
  p_customer_name TEXT DEFAULT NULL,
  p_notes TEXT DEFAULT NULL,
  p_lines JSONB DEFAULT '[]'::jsonb,
  p_customer_id UUID DEFAULT NULL,
  p_seller_employee_id UUID DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_sale JSONB;
  v_sale_id UUID;
  v_today DATE := (pg_catalog.now() AT TIME ZONE 'America/Argentina/Buenos_Aires')::DATE;
  v_name TEXT := NULLIF(pg_catalog.btrim(COALESCE(p_customer_name, '')), '');
  v_notes TEXT := NULLIF(pg_catalog.btrim(COALESCE(p_notes, '')), '');
  v_number INTEGER;
BEGIN
  PERFORM private.assert_module_access(p_company_id, ARRAY['comidas'], 'operate');
  IF p_lines IS NULL OR pg_catalog.jsonb_typeof(p_lines) <> 'array' OR pg_catalog.jsonb_array_length(p_lines) > 100 THEN
    RAISE EXCEPTION 'El detalle del pedido no es válido.';
  END IF;
  IF v_name IS NOT NULL AND pg_catalog.length(v_name) > 80 THEN
    RAISE EXCEPTION 'El nombre del cliente no puede superar los 80 caracteres.';
  END IF;
  IF v_notes IS NOT NULL AND pg_catalog.length(v_notes) > 300 THEN
    RAISE EXCEPTION 'La nota del pedido no puede superar los 300 caracteres.';
  END IF;

  -- Sin descuento: los combos ya traen su precio. Misma clave = misma venta (reintento seguro)
  v_sale := public.process_sale(
    p_company_id, p_idempotency_key, p_items, 0.00, p_payments, NULL, p_customer_id, NULL, false, p_seller_employee_id
  );
  v_sale_id := (v_sale ->> 'sale_id')::UUID;

  SELECT o.order_number INTO v_number FROM public.food_orders o WHERE o.sale_id = v_sale_id AND o.company_id = p_company_id;
  IF NOT FOUND THEN
    PERFORM pg_catalog.pg_advisory_xact_lock(pg_catalog.hashtextextended(p_company_id::TEXT || v_today::TEXT, 0));
    SELECT COALESCE(MAX(o.order_number), 0) + 1 INTO v_number
    FROM public.food_orders o WHERE o.company_id = p_company_id AND o.order_date = v_today;
    INSERT INTO public.food_orders (company_id, sale_id, order_date, order_number, customer_name, notes, lines, created_by)
    VALUES (p_company_id, v_sale_id, v_today, v_number, v_name, v_notes, p_lines, auth.uid());
  END IF;

  RETURN v_sale || pg_catalog.jsonb_build_object('order_number', v_number, 'order_date', v_today);
END;
$$;

REVOKE ALL ON FUNCTION public.process_food_sale(UUID, UUID, JSONB, JSONB, TEXT, TEXT, JSONB, UUID, UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.process_food_sale(UUID, UUID, JSONB, JSONB, TEXT, TEXT, JSONB, UUID, UUID) TO authenticated;
