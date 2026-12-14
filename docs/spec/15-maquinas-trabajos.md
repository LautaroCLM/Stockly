# 15 — Máquinas: trabajos, combustible, mantenimiento y rentabilidad

Estado: **tanda 1 hecha (2026-12-14)**. Migración `20261217000001_machine_jobs_and_details.sql`, tests pgTAP
`50_machine_jobs.test.sql`, tests de lógica `src/features/maquinas/jobMath.test.ts`.

Parte del pedido de llevar Máquinas, Atmosférico y Municipio a la estructura de la app anterior
(tanda 1 Máquinas, tanda 2 Atmosférico, tanda 3 Municipio).

## Pestañas
- **Máquinas**: el listado de siempre, con lo gastado en el período.
- **Trabajos**: fecha, máquina, cliente, operador, hora de inicio y fin, horas, precio por hora y observaciones.
  Las horas salen solas de inicio y fin (si el fin es anterior, pasó la medianoche); el total = horas x precio,
  columna generada en la base. Máximo 24 h por trabajo. No se editan ni se borran: se anulan con motivo.
- **Combustible** y **Mantenimiento**: se guardan como **gastos normales** de la máquina (categoría combustible o
  mantenimiento), así aparecen en Gastos y Finanzas. Datos extra en `machine_expense_details`: litros (obligatorio en
  combustible), horómetro y tipo de mantenimiento (service, reparación, repuesto, otro). Pueden salir de la caja abierta
  si son en efectivo. Para anular una carga se usa Gastos.
- **Estadísticas**: horas, trabajos, total generado, litros, gasto en combustible, combustible por hora y un gráfico
  generado vs. gastado por máquina.
- **Rentabilidad**: por máquina, generado − (combustible + mantenimiento + otros gastos) y margen.

## Permisos
Todo con el módulo **Máquinas**: ver para listar y estadísticas, operar para cargar y anular. Cargar combustible o
mantenimiento desde acá no exige el permiso de Gastos (`register_machine_expense`).

## Pendiente
- Los trabajos todavía no salen en el respaldo a Excel (combustible y mantenimiento sí, dentro de Gastos).
- Atmosférico sigue siendo Máquinas filtrado hasta la tanda 2.
