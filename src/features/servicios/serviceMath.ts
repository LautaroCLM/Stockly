import { fromHundredths, parseHundredths, toHundredths } from '@/lib/decimal';
import type { CollectionStatus, ServiceOrder, ServiceOrderInput, ServicePaymentInput } from './types';

/** Saldo pendiente exacto (total - cobrado). */
export function orderBalance(order: Pick<ServiceOrder, 'total' | 'paidTotal'>): number {
  return fromHundredths(toHundredths(order.total) - toHundredths(order.paidTotal));
}

export function collectionStatus(order: Pick<ServiceOrder, 'total' | 'paidTotal'>): CollectionStatus {
  const paid = toHundredths(order.paidTotal);
  if (paid <= 0) return 'pendiente';
  return paid >= toHundredths(order.total) ? 'cobrado' : 'parcial';
}

/** Vencido: tiene saldo y la fecha estimada de cobro ya pasó. */
export function isOverdue(order: Pick<ServiceOrder, 'total' | 'paidTotal' | 'dueDate'>, today: string): boolean {
  return order.dueDate !== null && order.dueDate < today && toHundredths(orderBalance(order)) > 0;
}

/** Búsqueda libre (sin distinguir mayúsculas ni acentos) sobre los textos de la orden. */
export function matchesSearch(order: ServiceOrder, search: string): boolean {
  const norm = (v: string) => v.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const q = norm(search.trim());
  if (!q) return true;
  const haystack = [order.clientName, order.clientPhone, order.address, order.description, order.expedientNumber,
    order.purchaseOrder, order.notes, `#${order.number}`].filter(Boolean).join(' ');
  return norm(haystack).includes(q);
}

const DAY_MS = 86_400_000;
const toMs = (iso: string) => {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
};

export type UpcomingGroup = 'vencidos' | 'semana' | 'mes' | 'despues' | 'sin_fecha';

export const UPCOMING_LABELS: Record<UpcomingGroup, string> = {
  vencidos: 'Vencidos',
  semana: 'Próximos 7 días',
  mes: 'Próximos 30 días',
  despues: 'Más adelante',
  sin_fecha: 'Sin fecha estimada',
};

/** Agrupa las órdenes con saldo según su fecha estimada de cobro, cada grupo ordenado por fecha. */
export function groupUpcoming(orders: readonly ServiceOrder[], today: string): Record<UpcomingGroup, ServiceOrder[]> {
  const groups: Record<UpcomingGroup, ServiceOrder[]> = { vencidos: [], semana: [], mes: [], despues: [], sin_fecha: [] };
  const todayMs = toMs(today);
  for (const o of orders) {
    if (toHundredths(orderBalance(o)) <= 0) continue;
    if (o.dueDate === null) groups.sin_fecha.push(o);
    else {
      const days = Math.round((toMs(o.dueDate) - todayMs) / DAY_MS);
      groups[days < 0 ? 'vencidos' : days <= 7 ? 'semana' : days <= 30 ? 'mes' : 'despues'].push(o);
    }
  }
  const byDue = (a: ServiceOrder, b: ServiceOrder) => (a.dueDate ?? '').localeCompare(b.dueDate ?? '') || a.number - b.number;
  for (const key of Object.keys(groups) as UpcomingGroup[]) groups[key].sort(byDue);
  return groups;
}

/** Totales generales: facturado, cobrado y pendiente, y cantidad por estado. */
export function orderTotals(orders: readonly ServiceOrder[]) {
  const sum = (pick: (o: ServiceOrder) => number) => fromHundredths(orders.reduce((acc, o) => acc + toHundredths(pick(o)), 0));
  const count = (s: CollectionStatus) => orders.filter((o) => collectionStatus(o) === s).length;
  return {
    count: orders.length,
    total: sum((o) => o.total),
    paid: sum((o) => o.paidTotal),
    pending: sum(orderBalance),
    byStatus: { pendiente: count('pendiente'), parcial: count('parcial'), cobrado: count('cobrado') } as Record<CollectionStatus, number>,
  };
}

/** Facturado y cobrado por mes (AAAA-MM) de los últimos `months` meses hasta `today`, del más viejo al más nuevo. */
export function monthlySeries(orders: readonly ServiceOrder[], today: string, months = 6) {
  const [y, m] = today.split('-').map(Number);
  const keys = Array.from({ length: months }, (_, i) => {
    const d = new Date(Date.UTC(y, m - 1 - (months - 1 - i), 1));
    return d.toISOString().slice(0, 7);
  });
  const cents = Object.fromEntries(keys.map((k) => [k, { total: 0, paid: 0, count: 0 }]));
  for (const o of orders) {
    const slot = cents[o.date.slice(0, 7)];
    if (!slot) continue;
    slot.total += toHundredths(o.total);
    slot.paid += toHundredths(o.paidTotal);
    slot.count += 1;
  }
  return keys.map((k) => ({ month: k, total: fromHundredths(cents[k].total), paid: fromHundredths(cents[k].paid), count: cents[k].count }));
}

/** Valida el alta o edición. Devuelve el mensaje de error o null. */
export function validateOrder(input: ServiceOrderInput, today: string, paidTotal = 0): string | null {
  if (!input.date) return 'Indicá la fecha.';
  if (input.date > today) return 'La fecha no puede ser futura.';
  if (input.kind === 'atmosferico' && !input.clientName.trim()) return 'Indicá el cliente u organismo.';
  const total = parseHundredths(input.total);
  if (total === null || total <= 0) return 'Indicá el total (mayor a 0, hasta dos decimales).';
  if (total < toHundredths(paidTotal)) return 'El total no puede ser menor a lo ya cobrado.';
  if (input.dueDate && input.dueDate < input.date) return 'La fecha estimada de cobro no puede ser anterior a la fecha.';
  return null;
}

/** Valida un cobro contra el saldo pendiente. */
export function validatePayment(input: ServicePaymentInput, balance: number, today: string): string | null {
  if (!input.date || input.date > today) return 'Indicá una fecha de cobro que no sea futura.';
  const amount = parseHundredths(input.amount);
  if (amount === null || amount <= 0) return 'Indicá el importe (mayor a 0, hasta dos decimales).';
  if (amount > toHundredths(balance)) return 'El cobro supera el saldo pendiente.';
  return null;
}
