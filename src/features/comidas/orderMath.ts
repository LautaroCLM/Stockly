import { fromHundredths, toHundredths } from '@/lib/decimal';
import type { FoodSellable, KitchenLine, OrderLine } from './types';

const keyOf = (kind: string, id: string) => `${kind}:${id}`;

let lineCounter = 0;
const nextLineId = () => `line-${++lineCounter}`;

/**
 * Suma un botón al pedido. Si ya hay una línea igual sin aclaración se le suma una unidad
 * (así tocar dos veces "Papas" da 2 papas); una línea con aclaración no se toca.
 */
export function addToOrder(lines: readonly OrderLine[], item: FoodSellable): OrderLine[] {
  const existing = lines.find((l) => l.kind === item.kind && l.refId === item.id && l.note === '');
  if (existing) return lines.map((l) => (l === existing ? { ...l, quantity: l.quantity + 1 } : l));
  return [
    ...lines,
    { lineId: nextLineId(), kind: item.kind, refId: item.id, name: item.name, unitPrice: item.price, quantity: 1, note: '', inKitchen: item.inKitchen },
  ];
}

/** Cambia la cantidad de una línea; con 0 o menos la quita. */
export function setLineQuantity(lines: readonly OrderLine[], lineId: string, quantity: number): OrderLine[] {
  if (!Number.isFinite(quantity) || quantity <= 0) return lines.filter((l) => l.lineId !== lineId);
  return lines.map((l) => (l.lineId === lineId ? { ...l, quantity: Math.floor(quantity) } : l));
}

export function setLineNote(lines: readonly OrderLine[], lineId: string, note: string): OrderLine[] {
  return lines.map((l) => (l.lineId === lineId ? { ...l, note: note.slice(0, 120) } : l));
}

export function orderTotal(lines: readonly OrderLine[]): number {
  // En centavos enteros: sin errores de coma flotante
  return fromHundredths(lines.reduce((sum, l) => sum + toHundredths(l.unitPrice) * l.quantity, 0));
}

export type SaleItemPayload = { product_id: string; quantity: number } | { combo_id: string; quantity: number };

/** Líneas de venta para el servidor: una por producto o combo (las aclaraciones no cambian lo que se vende). */
export function buildSaleItems(lines: readonly OrderLine[]): SaleItemPayload[] {
  const totals = new Map<string, { kind: OrderLine['kind']; id: string; quantity: number }>();
  for (const l of lines) {
    const key = keyOf(l.kind, l.refId);
    const current = totals.get(key);
    totals.set(key, { kind: l.kind, id: l.refId, quantity: (current?.quantity ?? 0) + l.quantity });
  }
  return [...totals.values()].map((t) => (t.kind === 'combo' ? { combo_id: t.id, quantity: t.quantity } : { product_id: t.id, quantity: t.quantity }));
}

/** Lo que va a cocina: solo las líneas marcadas, con su aclaración. */
export function kitchenLines(lines: readonly OrderLine[]): KitchenLine[] {
  return lines.filter((l) => l.inKitchen).map((l) => ({ name: l.name, quantity: l.quantity, note: l.note.trim() }));
}

/** Total de unidades del pedido (para el contador del botón Vender). */
export const orderUnits = (lines: readonly OrderLine[]): number => lines.reduce((sum, l) => sum + l.quantity, 0);
