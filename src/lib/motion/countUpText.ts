/**
 * Números dentro de un texto ya formateado en es-AR ("$ 4.560,00", "-92,3%", "12 ventas"):
 * se separa la parte numérica para poder contarla y se vuelve a escribir con el mismo formato.
 */
export interface NumericText {
  prefix: string;
  value: number;
  /** Cantidad de decimales que mostraba el texto original. */
  decimals: number;
  /** Si el original separaba los miles con punto. */
  grouped: boolean;
  suffix: string;
}

// Primer número del texto: miles con punto opcionales y decimales con coma
const NUMBER = /\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/;

export function parseNumericText(text: string): NumericText | null {
  const match = NUMBER.exec(text);
  if (!match) return null;
  const raw = match[0];
  const [intPart = '', decPart = ''] = raw.split(',');
  const value = Number(`${intPart.replace(/\./g, '')}.${decPart || '0'}`);
  if (!Number.isFinite(value)) return null;
  return {
    prefix: text.slice(0, match.index),
    value,
    decimals: decPart.length,
    grouped: raw.includes('.'),
    suffix: text.slice(match.index + raw.length),
  };
}

/** Escribe `value` con el formato de `shape` (mismos decimales, separador y textos alrededor). */
export function formatNumericText(shape: NumericText, value: number): string {
  const number = new Intl.NumberFormat('es-AR', {
    minimumFractionDigits: shape.decimals,
    maximumFractionDigits: shape.decimals,
    useGrouping: shape.grouped,
  }).format(Math.abs(value));
  return `${shape.prefix}${number}${shape.suffix}`;
}
