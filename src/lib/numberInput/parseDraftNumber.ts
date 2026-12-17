export interface DraftNumberRules {
  min?: number;
  max?: number;
  /** Solo enteros (cantidades de unidades, copias). */
  integer?: boolean;
}

/**
 * Convierte lo que la persona escribió en un número válido, o null si no se puede usar
 * (vacío o con letras). Acepta coma decimal ("2,5") y ajusta al rango permitido.
 */
export function parseDraftNumber(text: string, rules: DraftNumberRules = {}): number | null {
  const clean = text.trim().replace(',', '.');
  if (clean === '' || !/^-?\d*\.?\d+$|^-?\d+\.$/.test(clean)) return null;
  let n = Number(clean);
  if (!Number.isFinite(n)) return null;
  if (rules.integer) n = Math.round(n);
  if (rules.min !== undefined) n = Math.max(rules.min, n);
  if (rules.max !== undefined) n = Math.min(rules.max, n);
  return n;
}
