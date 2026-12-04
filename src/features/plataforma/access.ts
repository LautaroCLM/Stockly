import type { AccessState, BillingMode } from './types';

/**
 * Regla de acceso por mensualidad. Es espejo exacto de private.platform_access_until y
 * private.platform_access_state (supabase/migrations/20261215000001_platform_admin.sql):
 * la base es la que bloquea; esto solo sirve para mostrar y anticipar el resultado.
 * Todas las fechas son AAAA-MM-DD.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const ISO_MONTH = /^\d{4}-\d{2}$/;

function toUtc(date: string): Date {
  if (!ISO_DATE.test(date)) throw new Error(`Fecha inválida: ${date}`);
  const [y, m, d] = date.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function toIso(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function addDays(date: string, days: number): string {
  const value = toUtc(date);
  value.setUTCDate(value.getUTCDate() + days);
  return toIso(value);
}

/** Último día del mes de la fecha dada. */
export function endOfMonth(date: string): string {
  const value = toUtc(date);
  return toIso(new Date(Date.UTC(value.getUTCFullYear(), value.getUTCMonth() + 1, 0)));
}

/** AAAA-MM → primer día del mes (AAAA-MM-01). */
export function periodToDate(period: string): string {
  if (!ISO_MONTH.test(period)) throw new Error(`Período inválido: ${period}`);
  const month = Number(period.slice(5, 7));
  if (month < 1 || month > 12) throw new Error(`Período inválido: ${period}`);
  return `${period}-01`;
}

/** Mes siguiente a un período (AAAA-MM-DD → AAAA-MM). */
export function nextPeriod(period: string): string {
  return addDays(endOfMonth(period), 1).slice(0, 7);
}

export interface BillingInput {
  suspendedAt: string | null;
  billingMode: BillingMode;
  billingSince: string;
  graceDays: number;
  lastPaidPeriod: string | null;
}

/** Último día con acceso de una empresa mensual (null si es exenta). */
export function accessUntil(input: Omit<BillingInput, 'suspendedAt'>): string | null {
  if (input.billingMode === 'exempt') return null;
  const paidThrough = input.lastPaidPeriod ? endOfMonth(input.lastPaidPeriod) : input.billingSince;
  const base = paidThrough > input.billingSince ? paidThrough : input.billingSince;
  return addDays(base, input.graceDays);
}

export function accessState(input: BillingInput, today: string): AccessState {
  if (input.suspendedAt) return 'suspended';
  const until = accessUntil(input);
  if (until === null) return 'active';
  return today <= until ? 'active' : 'unpaid';
}

/** Días que faltan para el bloqueo (negativo si ya venció; null si es exenta). */
export function daysLeft(until: string | null, today: string): number | null {
  if (until === null) return null;
  return Math.round((toUtc(until).getTime() - toUtc(today).getTime()) / 86_400_000);
}

/** Período sugerido para el próximo pago: el siguiente al último pagado, o el mes actual. */
export function suggestedPeriod(lastPaidPeriod: string | null, today: string): string {
  return lastPaidPeriod ? nextPeriod(lastPaidPeriod) : today.slice(0, 7);
}

export const ACCESS_STATE_LABEL: Record<AccessState, string> = {
  active: 'Habilitada',
  suspended: 'Suspendida',
  unpaid: 'Mensualidad vencida',
};
