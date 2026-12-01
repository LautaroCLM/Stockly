import { describe, expect, it } from 'vitest';
import type { Sale } from '@/features/inventario/types';
import { addDays, argentinaDate, dayTotals, orderTitle, parseKitchenLines, placedFromOrder, receiptSale, resolveDay } from './historyModel';
import type { FoodHistoryOrder } from './types';

const sale = (over: Partial<Sale> = {}): Sale => ({
  id: 's1', tenantId: 'c', saleNumber: 'VTA-00000001', createdAt: '2026-11-30T20:00:00Z', clientName: 'Consumidor Final', items: [],
  subtotal: 100, discountPercent: 0, discountAmount: 0, total: 100, payments: [], status: 'completada', ...over,
});
const order = (over: Partial<FoodHistoryOrder> = {}): FoodHistoryOrder => ({
  id: 'o1', saleId: 's1', orderNumber: 14, orderDate: '2026-11-30', createdAt: '2026-11-30T20:00:00Z',
  customerName: 'Marta', notes: 'sin hielo', kitchen: [{ name: 'Promo asado', quantity: 1, note: 'sin chimichurri' }], sale: sale(), ...over,
});

describe('fechas', () => {
  it('hoy en Argentina: a las 23:30 de allá todavía es el mismo día aunque en UTC ya sea el siguiente', () => {
    expect(argentinaDate(new Date('2026-12-01T02:30:00Z'))).toBe('2026-11-30');
    expect(argentinaDate(new Date('2026-12-01T03:30:00Z'))).toBe('2026-12-01');
  });
  it('suma y resta días cruzando meses y años', () => {
    expect(addDays('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDays('2026-01-01', -1)).toBe('2025-12-31');
  });
  it('Hoy, Ayer y fecha elegida (no se permiten fechas futuras ni inválidas)', () => {
    const now = new Date('2026-12-01T15:00:00Z');
    expect(resolveDay('today', '', now)).toBe('2026-12-01');
    expect(resolveDay('yesterday', '', now)).toBe('2026-11-30');
    expect(resolveDay('custom', '2026-11-20', now)).toBe('2026-11-20');
    expect(resolveDay('custom', '2027-01-01', now)).toBe('2026-12-01');
    expect(resolveDay('custom', 'hola', now)).toBe('2026-12-01');
  });
});

describe('pedidos', () => {
  it('título con número y nombre', () => {
    expect(orderTitle(order())).toBe('Pedido N° 14 · Marta');
    expect(orderTitle(order({ customerName: '' }))).toBe('Pedido N° 14');
  });
  it('el recibo muestra el pedido donde va el cliente', () => {
    expect(receiptSale(order())?.clientName).toBe('Pedido N° 14 · Marta');
    expect(receiptSale(order({ sale: null }))).toBeNull();
  });
  it('la comanda se rearma con lo guardado', () => {
    expect(placedFromOrder(order())).toMatchObject({ orderNumber: 14, customerName: 'Marta', notes: 'sin hielo', saleNumber: 'VTA-00000001' });
  });
  it('lee las líneas de cocina y descarta lo inválido', () => {
    expect(parseKitchenLines([{ name: 'A', quantity: 2, note: 'x' }, { name: '' }, 5, null, { name: 'B', quantity: 0 }]))
      .toEqual([{ name: 'A', quantity: 2, note: 'x' }, { name: 'B', quantity: 1, note: '' }]);
    expect(parseKitchenLines('no')).toEqual([]);
  });
  it('el total del día no suma las ventas anuladas', () => {
    const orders = [order(), order({ id: 'o2', sale: sale({ total: 50.5 }) }), order({ id: 'o3', sale: sale({ status: 'anulada', total: 999 }) })];
    expect(dayTotals(orders)).toEqual({ count: 2, total: 150.5 });
  });
});
