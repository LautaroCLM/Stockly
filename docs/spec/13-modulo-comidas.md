# 13 — Módulo Comidas y Mostrador (fase 1)

Estado: **hecho y publicado (fase 1)**.

## Qué es

Pantalla de venta rápida para mostrador (para llevar): la persona toca botones agrupados, arma el pedido,
cobra y se imprime la comanda para cocina. Todo se apoya en el inventario y en el cobro que ya existen.

## Decisiones ya tomadas

- Stock **mixto**: todo lo que se vende es un producto del inventario o un **combo de productos del inventario**.
  Sin recetas. Una "promo asado" es un producto más.
- La casilla **"Se prepara en cocina"** vive en el producto/combo (se elige al armarlo, no al vender).
- Comanda en **impresora de tickets**. Solo sale lo marcado para cocina. Si no hay nada para cocina, no se imprime.
- **Número de pedido** corto, se reinicia cada día, sale en la comanda y en el recibo.
- Solo mostrador y para llevar (sin mesas).
- Por pedido: **nombre del cliente** (opcional) y **nota general**; por producto: **aclaración** de texto libre ("sin cebolla").
- Depósito: el de la PC, como en el resto de la app.
- Grupos y botones **por empresa** (todos ven la misma pantalla). Cada grupo tiene sus productos y combos; un producto puede estar en varios grupos; los grupos se ordenan con flechas.

## Base de datos (una migración por tema, con RLS y pgTAP)

1. **Marcas en `products`**
   - `tracks_stock boolean default true`: si es `false`, vender no descuenta ni exige stock (promos de cocina).
   - `food_only boolean default false`: el producto no aparece en Inventario y Venta, ni en la búsqueda general, ni en listas de precios para venta común; solo en el módulo.
   - Impacto: `process_sale` debe saltear el control y el movimiento de stock de los productos con `tracks_stock = false`.
     Hay que revisar que anulaciones y devoluciones sigan bien (si no hubo movimiento, no hay nada que devolver).
2. **`food_combos` y `food_combo_items`**: nombre, precio, activo, "se prepara en cocina"; y sus componentes (producto, cantidad).
   El precio del combo es propio; el costo se calcula de los componentes.
3. **`food_groups` y `food_group_buttons`**: grupo (nombre, orden) y botones (producto o combo, orden). Un botón apunta a un producto **o** a un combo.
4. **`food_orders`**: una fila por venta (`sale_id` único): número de pedido del día, nombre del cliente, nota, y las líneas de cocina
   (con sus aclaraciones) para poder reimprimir la comanda. El contador diario es por empresa.
5. **Venta:** RPC `process_food_sale` que, en una sola transacción, llama a `process_sale` y guarda el pedido.
   - Los combos se **expanden en el cliente**: cada componente viaja como ítem normal (descuenta su stock) y la diferencia contra el precio del combo
     se aplica como descuento de promoción. Así no se toca la lógica de precios ni de comisiones de `process_sale`.
   - Idempotente (misma clave = mismo pedido), con el depósito y el vendedor que ya soporta `process_sale`.
   - Compromiso: en el historial de ventas el combo aparece como sus componentes más un descuento "Promo …".
     El pedido guarda el nombre del combo para la comanda y el recibo del módulo.
6. **Permiso nuevo `comidas`** (empleado: sin acceso por defecto; el admin siempre opera). Armar grupos y combos exige operar; vender en el mostrador también.

## Pantallas (src/features/comidas)

- **Mostrador**: pestañas de grupos arriba, grilla de botones grandes, pedido a la derecha (cantidades, aclaración por línea, nombre del cliente,
  nota), total y **Vender**. Se pueden vender 1, 2 o 3 del mismo combo en el mismo pedido. Reutiliza el cobro actual (medios de pago, caja, factura electrónica).
- **Configuración**: crear/editar combos, crear grupos, elegir qué va en cada grupo, ordenar con flechas, marcar "Se prepara en cocina".
- Atajos y accesibilidad con teclado; estados de carga, vacío y error (con las guías nuevas).
- Entrada en el menú (grupo Operaciones Diarias), oculta por defecto como Atmosférico y Municipio.

## Impresión

- Tras cobrar: la **comanda** se imprime sola (número de pedido grande, hora, nombre, líneas de cocina con aclaraciones y nota).
  El **recibo** del cliente se imprime con un botón, como hoy.
- Limitación: el navegador imprime un documento por vez; en el escritorio se prueba con la impresora real. Si falla el diálogo,
  la comanda se puede reimprimir desde el pedido.

## Fuera de la fase 1

Pantalla en cocina con pedidos "listos", mesas, recetas con ingredientes, grupos por persona, informes específicos de comidas.

## Orden de trabajo y pruebas

1. Migraciones + `process_sale` con `tracks_stock` + pgTAP (descuento de combos, promo sin stock, anulación).
2. `process_food_sale` + contador de pedidos + pgTAP.
3. Lógica pura con tests: expansión de combos, descuento de promo, armado de la comanda.
4. Pantalla de configuración, luego el mostrador, luego impresión.
5. Verificación en el navegador local con la empresa de prueba; luego publicar con tu OK (migraciones en producción incluidas).

## Riesgos a vigilar

- `process_sale` es la función más delicada de la app: el cambio de `tracks_stock` va con pruebas antes y después.
- Impresión desde la app de escritorio: se confirma con tu impresora real.
- Ventas con combo y devoluciones parciales: se devuelve por componente, igual que hoy.
