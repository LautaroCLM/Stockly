/**
 * Formateadores estándar de moneda, números y fechas según lineamientos es-AR.
 */

export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

export function formatNumber(value: number): string {
  return new Intl.NumberFormat('es-AR').format(value);
}

/** Porcentaje con coma decimal: 12,5%. El -0,0 se muestra como 0,0. */
export function formatPercentValue(value: number, digits = 1): string {
  const factor = 10 ** digits;
  const rounded = Math.round(value * factor) / factor;
  const number = new Intl.NumberFormat('es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits })
    .format(rounded === 0 ? 0 : rounded); // evita el "-0,0"
  return `${number}%`;
}

/** Variación con signo: +12,5% / -3,0%. */
export function formatPercent(value: number): string {
  const text = formatPercentValue(value);
  return value > 0 && !text.startsWith('-') && text !== '0,0%' ? `+${text}` : text;
}

/** Monto abreviado para ejes de gráficos: $ 500, $ 1,5 mil, $ 2 M (igual en todos los navegadores). */
export function formatCurrencyCompact(amount: number): string {
  const abs = Math.abs(amount);
  const short = (n: number) => new Intl.NumberFormat('es-AR', { maximumFractionDigits: 1 }).format(n);
  const sign = amount < 0 ? '-' : '';
  if (abs >= 1_000_000) return `${sign}$ ${short(abs / 1_000_000)} M`;
  if (abs >= 1_000) return `${sign}$ ${short(abs / 1_000)} mil`;
  return `${sign}$ ${short(abs)}`;
}

const DATE_ONLY = /^(\d{4})-(\d{2})-(\d{2})$/;

/**
 * Convierte el texto en Date. Una fecha sin hora (YYYY-MM-DD, columnas `date`)
 * se interpreta en la zona local: `new Date('2026-11-03')` sería medianoche UTC,
 * que en Argentina (UTC-3) se muestra como el día anterior.
 */
function parseDate(dateString: string): Date {
  const match = DATE_ONLY.exec(dateString);
  if (match) {
    return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  }
  return new Date(dateString);
}

export function formatDateShort(dateString: string): string {
  const date = parseDate(dateString);
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(date);
}

export function formatDateTime(dateString: string): string {
  const date = new Date(dateString);
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
