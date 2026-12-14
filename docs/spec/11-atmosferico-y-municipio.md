# 11 — Módulos Atmosférico y Municipio

Estado: **hecha (2026-11-27)**. Migración `20261207000001_customer_municipality.sql`, tests pgTAP
`44_customer_municipality.test.sql`.

> **Actualización 2026-12-14 (tanda 2 del pedido "igual que la app vieja"):** Atmosférico dejó de ser Máquinas
> filtrado. Ahora tiene registro propio de **servicios** con cobros (`service_orders` + `service_order_payments`,
> migraciones `20261218000001-3`, tests `51_service_orders.test.sql`). Pestañas: Servicios (buscador, filtro por estado,
> tabla Número · Fecha · Cliente/Organismo · Dirección · Descripción · Total · Fecha est. cobro · Estado · Saldo),
> Próximos cobros (vencidos, 7 días, 30 días, más adelante, sin fecha) y Estadísticas (facturado, cobrado, saldo y
> gráfico de 6 meses). Cobros parciales; el efectivo entra a la caja abierta y, sin caja, se guarda igual con aviso.
> Las órdenes y los cobros no se borran: se anulan con motivo. El Resumen Financiero suma estos cobros.
>
> **Tanda 3 (2026-12-14):** Municipio ("Cuenta Corriente Municipio") usa la misma pantalla con `kind = 'municipio'`:
> Órdenes (Número · Fecha · Expediente/OC · Detalle · Total · Fecha est. cobro · Estado · Saldo), Próximos cobros y
> Estadísticas. Numeración propia. Permiso: Cobros y Pagos. Se quitó la vista vieja (Cobros y Pagos filtrado a clientes
> municipio y el listado de ventas al municipio). La marca "Es municipio" del cliente sigue existiendo, pero ya no se
> usa en este módulo. **Lo que sigue abajo es la versión anterior y quedó reemplazado.**

## Por qué
Un cliente de Stockly los pidió para organizarse. Otros módulos ya cumplen esa función, así que son
**vistas** de esos módulos con su propio nombre en el menú: no duplican datos.

## Atmosférico
- Es **Máquinas filtrado al tipo "Atmosférico"** (el tipo ya existía). Misma pantalla: camiones, estado y lo
  gastado en el período. "Nuevo atmosférico" crea la máquina con ese tipo.
- Los gastos se siguen cargando en Gastos eligiendo la máquina; se ven en Máquinas y en Atmosférico.
- Permiso: el mismo de **Máquinas**.

## Municipio
- Clientes con la marca **"Es municipio u organismo público"** (`customers.is_municipality`, se marca en el
  formulario del cliente; la guarda `set_customer_municipality`, permiso Clientes para operar).
- La pantalla es **Cobros y Pagos filtrado a esos clientes**: total a cobrar, saldo, estado de cuenta, cobrar y
  recordatorio por WhatsApp.
- Permiso: el mismo de **Cobros y Pagos**.
- Pendiente si hace falta: listado de ventas al municipio.

## Ocultos por defecto
- Los dos vienen ocultos en el menú de todos. Cada persona los activa en **Mis preferencias** ("Viene oculto:
  activalo si lo usás").
- Se guarda en `user_preferences.hidden_routes` como `show:atmosferico` / `show:municipio` (sin cambiar la base):
  en la app la lista sigue siendo "módulos ocultos".
