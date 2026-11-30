# 12 — Guías en pantallas vacías

Estado: **hecho, falta publicar**.

## Qué hay hoy
Unos 40 mensajes de "vacío" repartidos por la app. Dos están bien armados (productos y clientes: ícono, texto y
botón), pero el resto es una línea de texto suelta y cada pantalla lo hace distinto. Cuando una empresa recién empieza
no queda claro **qué hacer primero**, ni **dónde** (a veces hay que ir a otra pantalla).

## Decisiones
- **Un solo componente `EmptyGuide`** (`src/components/shared`) para todas las pantallas: ícono, título corto, una línea
  que explica **para qué sirve** y el **primer paso**, y botones. Se arma sobre lo que ya hacen productos y clientes, así
  se ven iguales en todos lados y en los dos temas.
- **Cuatro situaciones, cada una con su mensaje** (una función pura, con tests):
  1. **Sin datos todavía** → guía con el primer paso ("Todavía no hay proveedores. Cargá el primero para registrar compras").
  2. **Sin resultados por los filtros o la búsqueda** → "No encontramos nada con estos filtros" + botón "Limpiar filtros".
  3. **Error al cargar** → "No se pudo cargar" + "Reintentar". Nunca invita a crear (los datos no se borraron).
  4. **Sin permiso para crear** → mismo mensaje, sin botón y con "Pedile al administrador que lo cargue".
- **Botón principal** = la acción de esa pantalla ("Nuevo proveedor"). **Botón secundario** = ir a otra pantalla cuando
  hace falta algo antes (ej. Compras sin proveedores → "Ir a Proveedores"). Para navegar se usa un contexto chico
  (`useGoTo`), sin pasar props por todas las pantallas.
- Los textos se escriben una vez, en un solo archivo (`emptyGuides.ts`), en español de Argentina, cortos y sin jerga.

## Pantallas (en este orden)
1. **Venta y operación diaria:** Inventario y Clientes (pasan al componente nuevo), Historial de Ventas, Caja (turno sin
   movimientos y sin cierres), Compras, Proveedores, Gastos, Cobros y Pagos, Documentos.
2. **Equipo:** Empleados (y Fichaje de hoy), Máquinas y Atmosférico, Comisiones.
3. **Lo nuevo:** Listas de precios, Vencimientos, Depósitos (un solo depósito), Municipio, Cambio de precios (sin
   historial), Libro IVA e Informes, Auditoría.
4. **Modales de selección** (elegir cliente, producto o categoría sin resultados): solo se unifican los textos.

Ejemplos de guías que llevan al paso previo: Compras sin proveedores → "Ir a Proveedores"; Municipio sin clientes
marcados → "Ir a Clientes" (y dice cómo marcarlos); Vencimientos sin lotes → "Ir a Productos" (editar y marcar
"Controla vencimiento"); Comisiones sin vendedores → "Cargá el porcentaje en la lista de arriba".

## Atajos de teclado (opcional, chico)
Una ayuda que se abre con **?** (y desde la búsqueda Ctrl+K) con todos los atajos: Ctrl+K buscar, F2 buscar en
Inventario, F4 cobrar, + / − cantidad, Esc cerrar, F11 pantalla completa en la app de escritorio. Si no la querés, se saca.

## Lo que no cambia
- La guía de primeros pasos del Dashboard y los avisos de la campanita siguen como están.
- No se toca la base de datos: es un cambio solo de pantallas.

## Tests
- Vitest: la función que elige el mensaje (sin datos / sin resultados / error / sin permiso) y que los textos de cada
  pantalla existan.
- Navegador: cada pantalla vacía en la empresa de prueba, en modo claro y oscuro, con y sin permiso.
