import { describe, expect, it } from 'vitest';
import { addToOrder, buildSaleItems, kitchenLines, orderTotal, orderUnits, setLineNote, setLineQuantity } from './orderMath';
import type { FoodSellable, OrderLine } from './types';

const sellable = (over: Partial<FoodSellable> = {}): FoodSellable => ({
  kind: 'product', id: 'p1', name: 'Papas', price: 2500.5, inKitchen: false, outOfStock: false, ...over,
});

describe('addToOrder', () => {
  it('tocar dos veces el mismo botón suma una unidad', () => {
    const lines = addToOrder(addToOrder([], sellable()), sellable());
    expect(lines).toHaveLength(1);
    expect(lines[0].quantity).toBe(2);
  });
  it('una línea con aclaración no se toca: el botón agrega otra', () => {
    const first = addToOrder([], sellable());
    const noted = setLineNote(first, first[0].lineId, 'sin sal');
    const lines = addToOrder(noted, sellable());
    expect(lines).toHaveLength(2);
    expect(lines.map((l) => l.note)).toEqual(['sin sal', '']);
  });
  it('un producto y un combo con el mismo id son líneas distintas', () => {
    expect(addToOrder(addToOrder([], sellable()), sellable({ kind: 'combo' }))).toHaveLength(2);
  });
});

describe('cantidades y total', () => {
  const lines: OrderLine[] = addToOrder(addToOrder([], sellable()), sellable({ id: 'p2', name: 'Gaseosa', price: 1000 }));
  it('cambiar la cantidad y quitar con 0', () => {
    const more = setLineQuantity(lines, lines[0].lineId, 3);
    expect(more[0].quantity).toBe(3);
    expect(setLineQuantity(more, more[0].lineId, 0)).toHaveLength(1);
  });
  it('el total se calcula en centavos exactos', () => {
    expect(orderTotal(setLineQuantity(lines, lines[0].lineId, 3))).toBe(8501.5);
    expect(orderTotal([])).toBe(0);
  });
  it('cuenta las unidades', () => {
    expect(orderUnits(setLineQuantity(lines, lines[0].lineId, 3))).toBe(4);
  });
});

describe('buildSaleItems / kitchenLines', () => {
  it('une las líneas del mismo producto aunque tengan aclaraciones distintas', () => {
    const a = addToOrder([], sellable());
    const b = addToOrder(setLineNote(a, a[0].lineId, 'sin sal'), sellable());
    expect(buildSaleItems(b)).toEqual([{ product_id: 'p1', quantity: 2 }]);
  });
  it('los combos viajan como combo_id', () => {
    const lines = setLineQuantity(addToOrder([], sellable({ kind: 'combo', id: 'c1' })), 'x', 1);
    expect(buildSaleItems(lines)).toEqual([{ combo_id: 'c1', quantity: 1 }]);
  });
  it('la comanda lleva solo lo marcado para cocina, con su aclaración', () => {
    const base = addToOrder(addToOrder([], sellable({ id: 'asado', name: 'Promo asado', inKitchen: true })), sellable());
    const noted = setLineNote(base, base[0].lineId, ' sin chimichurri ');
    expect(kitchenLines(noted)).toEqual([{ name: 'Promo asado', quantity: 1, note: 'sin chimichurri' }]);
  });
  it('sin nada para cocina la comanda queda vacía', () => {
    expect(kitchenLines(addToOrder([], sellable()))).toEqual([]);
  });
});
