import { describe, expect, it } from 'vitest';
import { accessState, accessUntil, daysLeft, endOfMonth, nextPeriod, periodToDate, suggestedPeriod } from './access';
import type { BillingInput } from './access';

const monthly = (overrides: Partial<BillingInput> = {}): BillingInput => ({
  suspendedAt: null,
  billingMode: 'monthly',
  billingSince: '2026-01-01',
  graceDays: 10,
  lastPaidPeriod: null,
  ...overrides,
});

describe('accessState (espejo de la regla en la base)', () => {
  it('una empresa exenta siempre está habilitada', () => {
    expect(accessState({ ...monthly(), billingMode: 'exempt' }, '2030-01-01')).toBe('active');
  });

  it('la suspensión gana sobre cualquier modalidad', () => {
    expect(accessState({ ...monthly(), billingMode: 'exempt', suspendedAt: '2026-12-01T10:00:00Z' }, '2026-12-02')).toBe('suspended');
    expect(accessState(monthly({ lastPaidPeriod: '2026-12-01', suspendedAt: '2026-12-01T10:00:00Z' }), '2026-12-02')).toBe('suspended');
  });

  it('con noviembre pago queda habilitada hasta el 10 de diciembre inclusive', () => {
    const input = monthly({ lastPaidPeriod: '2026-11-01' });
    expect(accessState(input, '2026-12-10')).toBe('active');
    expect(accessState(input, '2026-12-11')).toBe('unpaid');
  });

  it('sin pagos, la gracia corre desde el alta en mensual', () => {
    const input = monthly({ billingSince: '2026-12-01' });
    expect(accessState(input, '2026-12-11')).toBe('active');
    expect(accessState(input, '2026-12-12')).toBe('unpaid');
  });

  it('un pago viejo no acorta el plazo de un alta reciente en mensual', () => {
    expect(accessUntil(monthly({ billingSince: '2026-12-05', lastPaidPeriod: '2026-06-01' }))).toBe('2026-12-15');
  });

  it('sin días de gracia se bloquea el día siguiente al fin del período', () => {
    const input = monthly({ graceDays: 0, lastPaidPeriod: '2027-02-01' });
    expect(accessUntil(input)).toBe('2027-02-28');
    expect(accessState(input, '2027-03-01')).toBe('unpaid');
  });

  it('una exenta no tiene fecha límite', () => {
    expect(accessUntil({ billingMode: 'exempt', billingSince: '2026-01-01', graceDays: 10, lastPaidPeriod: null })).toBeNull();
  });
});

describe('fechas y períodos', () => {
  it('calcula fin de mes en años bisiestos', () => {
    expect(endOfMonth('2028-02-10')).toBe('2028-02-29');
    expect(endOfMonth('2026-12-01')).toBe('2026-12-31');
  });

  it('pasa de diciembre a enero del año siguiente', () => {
    expect(nextPeriod('2026-12-01')).toBe('2027-01');
  });

  it('sugiere el mes siguiente al último pago, o el actual si no hay', () => {
    expect(suggestedPeriod('2026-11-01', '2026-12-04')).toBe('2026-12');
    expect(suggestedPeriod(null, '2026-12-04')).toBe('2026-12');
  });

  it('rechaza períodos inválidos', () => {
    expect(periodToDate('2026-12')).toBe('2026-12-01');
    expect(() => periodToDate('2026-13')).toThrow();
    expect(() => periodToDate('12/2026')).toThrow();
  });

  it('cuenta los días que faltan para el bloqueo', () => {
    expect(daysLeft('2026-12-10', '2026-12-04')).toBe(6);
    expect(daysLeft('2026-12-01', '2026-12-04')).toBe(-3);
    expect(daysLeft(null, '2026-12-04')).toBeNull();
  });
});
