import { useCallback, useMemo, useState } from 'react';
import { addToOrder, orderTotal, orderUnits, setLineNote, setLineQuantity } from '../orderMath';
import type { FoodSellable, OrderLine } from '../types';

/** Pedido en armado en el mostrador: líneas, nombre del cliente y nota general. */
export function useFoodOrder() {
  const [lines, setLines] = useState<OrderLine[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [notes, setNotes] = useState('');

  const add = useCallback((item: FoodSellable) => setLines((l) => addToOrder(l, item)), []);
  const setQuantity = useCallback((lineId: string, quantity: number) => setLines((l) => setLineQuantity(l, lineId, quantity)), []);
  const setNote = useCallback((lineId: string, note: string) => setLines((l) => setLineNote(l, lineId, note)), []);
  const clear = useCallback(() => { setLines([]); setCustomerName(''); setNotes(''); }, []);

  const total = useMemo(() => orderTotal(lines), [lines]);
  const units = useMemo(() => orderUnits(lines), [lines]);

  return { lines, customerName, setCustomerName, notes, setNotes, add, setQuantity, setNote, clear, total, units };
}

export type FoodOrderState = ReturnType<typeof useFoodOrder>;
