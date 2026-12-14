import { fromHundredths, multiplyToCents, parseHundredths, toHundredths } from '@/lib/decimal';
import type { MachineJobInput, MachineStats } from './types';

const TIME = /^([01]\d|2[0-3]):([0-5]\d)$/;
const MAX_HOURS_HUNDREDTHS = 24 * 100;

/** Minutos desde la medianoche de una hora "HH:MM", o null si no es válida. */
function toMinutes(value: string): number | null {
  const match = TIME.exec(value.trim());
  return match ? Number(match[1]) * 60 + Number(match[2]) : null;
}

/**
 * Horas entre inicio y fin, en centésimas (4,5 h -> 450).
 * Si el fin es anterior al inicio, el trabajo pasó la medianoche. Null si falta alguna hora o son iguales.
 */
export function hoursBetween(start: string, end: string): number | null {
  const from = toMinutes(start);
  const to = toMinutes(end);
  if (from === null || to === null || from === to) return null;
  const minutes = to > from ? to - from : to + 1440 - from;
  return Math.round((minutes * 100) / 60);
}

/** Texto para el campo de horas a partir de centésimas: 450 -> "4,5". */
export function hoursToText(hundredths: number): string {
  return String(fromHundredths(hundredths)).replace('.', ',');
}

/** Total del trabajo en centavos: horas x precio por hora, redondeado como en la base. */
export function jobTotalCents(hoursHundredths: number, priceCents: number): number {
  return multiplyToCents(priceCents, hoursHundredths);
}

/** Total que muestra el formulario mientras se escribe, o null si falta algún dato. */
export function previewJobTotal(input: Pick<MachineJobInput, 'hours' | 'pricePerHour'>): number | null {
  const hours = parseHundredths(input.hours);
  const price = input.pricePerHour.trim() === '' ? 0 : parseHundredths(input.pricePerHour);
  if (hours === null || hours <= 0 || price === null) return null;
  return fromHundredths(jobTotalCents(hours, price));
}

/** Valida el trabajo antes de guardarlo. Devuelve el mensaje de error o null. */
export function validateJob(input: MachineJobInput, today: string): string | null {
  if (!input.machineId) return 'Elegí la máquina.';
  if (!input.date) return 'Indicá la fecha del trabajo.';
  if (input.date > today) return 'La fecha del trabajo no puede ser futura.';
  const hasStart = input.startTime.trim() !== '';
  const hasEnd = input.endTime.trim() !== '';
  if (hasStart !== hasEnd) return 'Indicá la hora de inicio y la de fin, o ninguna de las dos.';
  if (hasStart && hoursBetween(input.startTime, input.endTime) === null) return 'La hora de fin tiene que ser distinta a la de inicio.';
  const hours = parseHundredths(input.hours);
  if (hours === null || hours <= 0) return 'Indicá las horas trabajadas (hasta dos decimales).';
  if (hours > MAX_HOURS_HUNDREDTHS) return 'Un trabajo no puede superar las 24 horas: cargalo por día.';
  if (input.pricePerHour.trim() !== '' && parseHundredths(input.pricePerHour) === null) {
    return 'El precio por hora no es válido (hasta dos decimales).';
  }
  if (input.customerName.length > 120 || input.operatorName.length > 120) return 'Cliente y operador admiten hasta 120 caracteres.';
  if (input.notes.length > 500) return 'Las observaciones admiten hasta 500 caracteres.';
  return null;
}

/** Resultado de una máquina en el período: lo que generó con trabajos menos lo que gastó. */
export function machineResult(stats: Pick<MachineStats, 'income' | 'expenses'>): number {
  return fromHundredths(toHundredths(stats.income) - toHundredths(stats.expenses));
}

/** Margen sobre lo generado (resultado / ingresos), en porcentaje con un decimal; null sin ingresos. */
export function machineMargin(stats: Pick<MachineStats, 'income' | 'expenses'>): number | null {
  const income = toHundredths(stats.income);
  if (income <= 0) return null;
  return Math.round(((income - toHundredths(stats.expenses)) * 1000) / income) / 10;
}

/** Costo de combustible por hora trabajada; null si no trabajó. */
export function fuelCostPerHour(stats: Pick<MachineStats, 'fuel' | 'hours'>): number | null {
  const hours = toHundredths(stats.hours);
  if (hours <= 0) return null;
  return Math.round((toHundredths(stats.fuel) * 100) / hours) / 100;
}

/** Suma los números de todas las máquinas (para los totales de Estadísticas y Rentabilidad). */
export function sumStats(rows: readonly MachineStats[]) {
  const sum = (pick: (s: MachineStats) => number) => fromHundredths(rows.reduce((acc, s) => acc + toHundredths(pick(s)), 0));
  return {
    jobsCount: rows.reduce((acc, s) => acc + s.jobsCount, 0),
    hours: sum((s) => s.hours),
    income: sum((s) => s.income),
    fuel: sum((s) => s.fuel),
    liters: sum((s) => s.liters),
    maintenance: sum((s) => s.maintenance),
    other: sum((s) => s.other),
    expenses: sum((s) => s.expenses),
  };
}
