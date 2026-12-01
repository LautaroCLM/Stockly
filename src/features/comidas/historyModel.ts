import type { Sale } from '@/features/inventario/types';
import type { FoodHistoryOrder, KitchenLine, PlacedOrder } from './types';

const AR_TIMEZONE = 'America/Argentina/Buenos_Aires';

/** Fecha de hoy en Argentina (AAAA-MM-DD), igual a la que guarda el servidor en cada pedido. */
export function argentinaDate(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: AR_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
}

/** Suma días a una fecha AAAA-MM-DD (sin depender de la zona horaria del equipo). */
export function addDays(date: string, days: number): string {
  const [y, m, d] = date.split('-').map(Number);
  const moved = new Date(Date.UTC(y, m - 1, d + days));
  return moved.toISOString().slice(0, 10);
}

export type DayChoice = 'today' | 'yesterday' | 'custom';

/** Fecha elegida: Hoy, Ayer o la fecha puesta a mano (si no es válida, vuelve a hoy). */
export function resolveDay(choice: DayChoice, custom: string, now: Date = new Date()): string {
  const today = argentinaDate(now);
  if (choice === 'today') return today;
  if (choice === 'yesterday') return addDays(today, -1);
  return /^\d{4}-\d{2}-\d{2}$/.test(custom) && custom <= today ? custom : today;
}

/** Líneas de cocina guardadas en el pedido (JSON de la base); lo que no tiene el formato esperado se descarta. */
export function parseKitchenLines(value: unknown): KitchenLine[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((raw) => {
    if (!raw || typeof raw !== 'object') return [];
    const { name, quantity, note } = raw as Record<string, unknown>;
    if (typeof name !== 'string' || name === '') return [];
    return [{ name, quantity: Number(quantity) > 0 ? Number(quantity) : 1, note: typeof note === 'string' ? note : '' }];
  });
}

/** "Pedido N° 14 · Marta": el título de la caja y el cliente que figura en el recibo. */
export function orderTitle(order: Pick<FoodHistoryOrder, 'orderNumber' | 'customerName'>): string {
  return `Pedido N° ${order.orderNumber}${order.customerName ? ` · ${order.customerName}` : ''}`;
}

/** Recibo del cliente: la venta con el número de pedido y el nombre donde va el cliente. */
export function receiptSale(order: FoodHistoryOrder): Sale | null {
  return order.sale ? { ...order.sale, clientName: orderTitle(order) } : null;
}

/** Datos de la comanda para volver a imprimirla. */
export function placedFromOrder(order: FoodHistoryOrder): PlacedOrder {
  return {
    saleId: order.saleId, saleNumber: order.sale?.saleNumber ?? '', orderNumber: order.orderNumber, orderDate: order.orderDate,
    customerName: order.customerName, notes: order.notes, createdAt: order.createdAt, kitchen: order.kitchen,
  };
}

/** Pedidos y total del día. Las ventas anuladas no suman. */
export function dayTotals(orders: readonly FoodHistoryOrder[]): { count: number; total: number } {
  const valid = orders.filter((o) => o.sale && o.sale.status !== 'anulada');
  const cents = valid.reduce((sum, o) => sum + Math.round((o.sale?.total ?? 0) * 100), 0);
  return { count: valid.length, total: cents / 100 };
}
