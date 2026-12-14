import { describe, expect, it } from 'vitest';
import {
  collectionStatus, groupUpcoming, isOverdue, matchesSearch, monthlySeries, orderBalance, orderTotals, validateOrder, validatePayment,
} from './serviceMath';
import type { ServiceOrder, ServiceOrderInput } from './types';

const order = (over: Partial<ServiceOrder> = {}): ServiceOrder => ({
  id: 'o1', kind: 'atmosferico', number: 1, date: '2026-12-01', clientName: 'Leonardo Fernando', clientPhone: '3795106472',
  address: '9 de julio y empedrado', description: 'Desagote', expedientNumber: null, purchaseOrder: null,
  total: 60000, paidTotal: 0, dueDate: '2026-12-20', notes: null, ...over,
});

const input = (over: Partial<ServiceOrderInput> = {}): ServiceOrderInput => ({
  orderId: null, kind: 'atmosferico', date: '2026-12-10', clientName: 'Juan', clientPhone: '', address: '', description: '',
  expedientNumber: '', purchaseOrder: '', total: '60000', dueDate: '', notes: '', ...over,
});

describe('saldo y estado', () => {
  it('saldo exacto y estado según lo cobrado', () => {
    expect(orderBalance(order({ total: 0.3, paidTotal: 0.1 }))).toBe(0.2);
    expect(collectionStatus(order())).toBe('pendiente');
    expect(collectionStatus(order({ paidTotal: 100 }))).toBe('parcial');
    expect(collectionStatus(order({ paidTotal: 60000 }))).toBe('cobrado');
  });
  it('vencido solo con saldo y fecha pasada', () => {
    expect(isOverdue(order({ dueDate: '2026-12-10' }), '2026-12-14')).toBe(true);
    expect(isOverdue(order({ dueDate: '2026-12-10', paidTotal: 60000 }), '2026-12-14')).toBe(false);
    expect(isOverdue(order({ dueDate: null }), '2026-12-14')).toBe(false);
  });
});

describe('búsqueda', () => {
  it('busca sin acentos ni mayúsculas en cliente, dirección y número', () => {
    expect(matchesSearch(order(), 'EMPEDRADO')).toBe(true);
    expect(matchesSearch(order({ clientName: 'Martín' }), 'martin')).toBe(true);
    expect(matchesSearch(order({ number: 28 }), '#28')).toBe(true);
    expect(matchesSearch(order(), 'zanja')).toBe(false);
  });
});

describe('próximos cobros', () => {
  it('agrupa por fecha estimada y deja afuera lo cobrado', () => {
    const g = groupUpcoming([
      order({ id: 'a', dueDate: '2026-12-01' }),
      order({ id: 'b', dueDate: '2026-12-18' }),
      order({ id: 'c', dueDate: '2027-01-05' }),
      order({ id: 'd', dueDate: '2027-03-01' }),
      order({ id: 'e', dueDate: null }),
      order({ id: 'f', paidTotal: 60000 }),
    ], '2026-12-14');
    expect(g.vencidos.map((o) => o.id)).toEqual(['a']);
    expect(g.semana.map((o) => o.id)).toEqual(['b']);
    expect(g.mes.map((o) => o.id)).toEqual(['c']);
    expect(g.despues.map((o) => o.id)).toEqual(['d']);
    expect(g.sin_fecha.map((o) => o.id)).toEqual(['e']);
  });
});

describe('estadísticas', () => {
  it('totales exactos y por estado', () => {
    const t = orderTotals([order({ total: 0.1 }), order({ total: 0.2, paidTotal: 0.2 })]);
    expect(t.total).toBe(0.3);
    expect(t.pending).toBe(0.1);
    expect(t.byStatus).toEqual({ pendiente: 1, parcial: 0, cobrado: 1 });
  });
  it('serie mensual de los últimos meses, cruzando el año', () => {
    const s = monthlySeries([order({ date: '2026-12-01' }), order({ date: '2026-08-15', paidTotal: 1000 })], '2027-01-10', 6);
    expect(s.map((r) => r.month)).toEqual(['2026-08', '2026-09', '2026-10', '2026-11', '2026-12', '2027-01']);
    expect(s[0]).toEqual({ month: '2026-08', total: 60000, paid: 1000, count: 1 });
    expect(s[4].total).toBe(60000);
  });
});

describe('validaciones', () => {
  const today = '2026-12-14';
  it('orden válida y errores comunes', () => {
    expect(validateOrder(input(), today)).toBeNull();
    expect(validateOrder(input({ clientName: ' ' }), today)).toMatch(/cliente/);
    expect(validateOrder(input({ kind: 'municipio', clientName: '' }), today)).toBeNull();
    expect(validateOrder(input({ total: '0' }), today)).toMatch(/total/);
    expect(validateOrder(input({ dueDate: '2026-12-01' }), today)).toMatch(/anterior/);
    expect(validateOrder(input({ total: '100' }), today, 200)).toMatch(/ya cobrado/);
  });
  it('el cobro no supera el saldo', () => {
    const p = { date: today, amount: '60000,01', method: 'efectivo' as const, notes: '' };
    expect(validatePayment(p, 60000, today)).toMatch(/saldo/);
    expect(validatePayment({ ...p, amount: '60000' }, 60000, today)).toBeNull();
  });
});
