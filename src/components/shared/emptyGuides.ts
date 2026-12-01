import type { RouteId } from '@/types';

/**
 * Textos de las guías de pantalla vacía, todos en un solo lugar.
 * Cada guía dice qué es esa pantalla, cuál es el primer paso y, si hace falta algo antes, a dónde ir.
 */
export type GuideKey =
  | 'inventario' | 'clientes' | 'ventas' | 'caja-cierres' | 'caja-movimientos' | 'compras' | 'proveedores'
  | 'gastos' | 'cobros-clientes' | 'cobros-proveedores' | 'documentos' | 'empleados' | 'fichaje' | 'maquinas'
  | 'atmosferico' | 'comisiones' | 'listas' | 'vencimientos' | 'depositos' | 'municipio' | 'municipio-cuenta' | 'municipio-ventas'
  | 'precios-historial' | 'libro-iva' | 'auditoria' | 'asistencia' | 'movimientos' | 'comidas' | 'comidas-historial';

export type EmptyIconName =
  | 'Boxes' | 'Users' | 'Receipt' | 'Wallet' | 'ShoppingCart' | 'Truck' | 'ReceiptText' | 'ArrowLeftRight' | 'FileText'
  | 'UserCheck' | 'Tractor' | 'Droplets' | 'Percent' | 'Tags' | 'CalendarClock' | 'Warehouse' | 'Landmark' | 'FileBarChart'
  | 'ScrollText' | 'Clock' | 'History' | 'UtensilsCrossed';

export interface Guide {
  icon: EmptyIconName;
  /** Título cuando todavía no hay nada. */
  title: string;
  /** Para qué sirve la pantalla y cuál es el primer paso. */
  hint: string;
  /** Botón principal (la acción de esa pantalla). */
  primary?: string;
  /** Si hace falta otra pantalla antes: texto del botón y a dónde lleva. */
  go?: { label: string; route: RouteId };
  /** Qué hacer si alguien sin permiso ve la pantalla vacía. */
  noPermission?: string;
}

const ASK_ADMIN = 'Pedile al administrador que lo cargue.';

export const GUIDES: Record<GuideKey, Guide> = {
  'comidas-historial': { icon: 'UtensilsCrossed', title: 'No hubo ventas en el mostrador este día', hint: 'Las ventas de comidas que cobres desde el Mostrador aparecen acá, una por una, con su recibo y su comanda.' },
  comidas: { icon: 'UtensilsCrossed', title: 'Todavía no armaste tu pantalla de ventas', hint: 'En Configuración creá un grupo (por ejemplo "Parrilla" o "Snacks") y elegí qué productos y promos vende. Después alcanza con tocar los botones para armar el pedido.', primary: 'Armar mi pantalla', noPermission: 'Pedile al administrador que arme los grupos.' },
  inventario: { icon: 'Boxes', title: 'Todavía no hay productos cargados', hint: 'Creá el primer producto de esta empresa para empezar a vender y a controlar el stock.', primary: 'Nuevo producto', noPermission: ASK_ADMIN },
  clientes: { icon: 'Users', title: 'Todavía no hay clientes', hint: 'Cargá tus clientes para asociarlos a las ventas, darles lista de precios y llevar su cuenta corriente.', primary: 'Registrar primer cliente', noPermission: ASK_ADMIN },
  ventas: { icon: 'Receipt', title: 'Todavía no hay ventas', hint: 'Las ventas que cobres en el mostrador van a aparecer acá, con su ticket y su factura.', go: { label: 'Ir a vender', route: 'inventario' } },
  'caja-cierres': { icon: 'Wallet', title: 'Todavía no se cerró ninguna caja', hint: 'Cuando cierres tu primer turno, el resumen y la diferencia de efectivo van a quedar guardados acá.' },
  'caja-movimientos': { icon: 'Wallet', title: 'Sin ingresos ni retiros en este turno', hint: 'Las ventas en efectivo se suman solas. Usá "Ingreso" o "Retiro" para anotar otros movimientos de efectivo.' },
  compras: { icon: 'ShoppingCart', title: 'Todavía no hay compras', hint: 'Registrá lo que le comprás a tus proveedores para sumar el stock y llevar sus costos.', primary: 'Registrar primera compra', go: { label: 'Primero cargá un proveedor', route: 'proveedores' }, noPermission: ASK_ADMIN },
  proveedores: { icon: 'Truck', title: 'Todavía no hay proveedores', hint: 'Cargá a quienes te venden mercadería para registrar compras y saber cuánto les debés.', primary: 'Nuevo proveedor', noPermission: ASK_ADMIN },
  gastos: { icon: 'ReceiptText', title: 'Todavía no registraste gastos', hint: 'Anotá combustible, alquiler, servicios y otros gastos para ver cuánto ganás de verdad.', primary: 'Registrar primer gasto', noPermission: ASK_ADMIN },
  'cobros-clientes': { icon: 'ArrowLeftRight', title: 'Nadie te debe nada', hint: 'Cuando vendas "a cuenta corriente" a un cliente, su deuda aparece acá para que registres los cobros.', go: { label: 'Ir a Clientes', route: 'clientes' } },
  'cobros-proveedores': { icon: 'ArrowLeftRight', title: 'No le debés nada a ningún proveedor', hint: 'Cuando registres una compra "a pagar", la deuda aparece acá para que anotes los pagos.', go: { label: 'Ir a Compras', route: 'compras' } },
  documentos: { icon: 'FileText', title: 'Todavía no hay documentos emitidos', hint: 'Elegí un tipo de documento arriba (presupuesto, remito o garantía) para armar el primero, listo para imprimir o mandar.', noPermission: ASK_ADMIN },
  empleados: { icon: 'UserCheck', title: 'Todavía no cargaste empleados', hint: 'Cargá a tu equipo para registrar sus horarios, fichajes y, si venden, su comisión.', primary: 'Nuevo empleado', noPermission: ASK_ADMIN },
  fichaje: { icon: 'Clock', title: 'Todavía no hay empleados cargados', hint: 'Para fichar tiene que haber personal cargado.', noPermission: ASK_ADMIN },
  asistencia: { icon: 'Clock', title: 'Sin registros en este período', hint: 'Probá con otras fechas. Los fichajes aparecen cuando el personal marca entrada y salida.' },
  maquinas: { icon: 'Tractor', title: 'Todavía no cargaste máquinas', hint: 'Cargá tus máquinas y vehículos para ver cuánto gastás en cada una (combustible, repuestos, mantenimiento).', primary: 'Nueva máquina', noPermission: ASK_ADMIN },
  atmosferico: { icon: 'Droplets', title: 'Todavía no hay camiones atmosféricos', hint: 'Cargá tus camiones atmosféricos para ver lo que gastás en cada uno. Se cargan como máquinas de tipo Atmosférico.', primary: 'Nuevo atmosférico', noPermission: ASK_ADMIN },
  comisiones: { icon: 'Percent', title: 'No hay ventas con vendedor en este período', hint: 'El vendedor se elige al cobrar. Antes, cargá el porcentaje de cada uno en la lista de arriba.' },
  listas: { icon: 'Tags', title: 'Todavía no hay listas de precios', hint: 'Creá una lista, por ejemplo "Mayorista" con -15 %, y asignala a un cliente: sus ventas se cobran con esa lista.', primary: 'Nueva lista', noPermission: ASK_ADMIN },
  vencimientos: { icon: 'CalendarClock', title: 'Todavía no hay productos con vencimiento y stock', hint: 'Editá un producto y marcá "Controla vencimiento"; después cargá la fecha en cada compra.', go: { label: 'Ir a Productos', route: 'inventario' } },
  depositos: { icon: 'Warehouse', title: 'Tenés un solo depósito', hint: 'Agregá otro (por ejemplo "Salón") para llevar el stock por lugar y pasar mercadería de uno a otro.' },
  municipio: { icon: 'Landmark', title: 'Todavía no hay clientes marcados como municipio', hint: 'Editá el cliente en Clientes y marcá "Es municipio u organismo público": su cuenta corriente y sus ventas aparecen acá.', go: { label: 'Ir a Clientes', route: 'clientes' } },
  'municipio-cuenta': { icon: 'Landmark', title: 'Ningún municipio tiene deuda', hint: 'Cuando le vendas a cuenta corriente a un municipio, su deuda aparece acá para que registres los cobros.' },
  'municipio-ventas': { icon: 'Landmark', title: 'Todavía no hay ventas a municipios', hint: 'Cuando le vendas a un cliente marcado como municipio, la venta aparece acá.' },
  'precios-historial': { icon: 'Percent', title: 'Todavía no se hicieron cambios de precios', hint: 'Subí o bajá precios de muchos productos a la vez. Cada cambio queda registrado acá.' },
  'libro-iva': { icon: 'FileBarChart', title: 'No hay comprobantes autorizados en este período', hint: 'El Libro IVA Ventas se arma con las facturas que autoriza ARCA. Probá con otro período o emití facturas desde una venta.', go: { label: 'Ir a Historial de Ventas', route: 'ventas' } },
  auditoria: { icon: 'ScrollText', title: 'No hay registros', hint: 'Acá queda anotado quién hizo cada cambio importante. Probá con otros filtros.' },
  movimientos: { icon: 'History', title: 'Todavía no hay movimientos de stock', hint: 'Cada venta, compra, ajuste o transferencia queda registrada acá. Cargá stock desde Inventario para empezar.', go: { label: 'Ir a Inventario', route: 'inventario' } },
};

/** Situación de la pantalla vacía. */
export type EmptyVariant = 'no-data' | 'no-results' | 'error' | 'no-permission';

/**
 * Qué mensaje corresponde:
 *  - error: la carga falló (los datos no se borraron: nunca se invita a crear);
 *  - no-results: hay datos pero los filtros o la búsqueda no encuentran nada;
 *  - no-permission: no hay datos y esta persona no puede crearlos;
 *  - no-data: no hay datos y se puede empezar.
 */
export function emptyVariant(input: { hasError?: boolean; isDatasetEmpty: boolean; canCreate?: boolean }): EmptyVariant {
  if (input.hasError) return 'error';
  if (!input.isDatasetEmpty) return 'no-results';
  if (input.canCreate === false) return 'no-permission';
  return 'no-data';
}
