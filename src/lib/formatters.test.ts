import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { formatCurrency, formatCurrencyCompact, formatDateShort, formatPercent, formatPercentValue } from './formatters';

describe('formatDateShort', () => {
  beforeEach(() => {
    vi.stubEnv('TZ', 'America/Argentina/Buenos_Aires');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it('muestra una fecha sin hora como el mismo día, sin correrla por UTC', () => {
    expect(formatDateShort('2026-11-03')).toBe('03/11/2026');
    expect(formatDateShort('2026-01-01')).toBe('01/01/2026');
  });

  it('sigue formateando timestamps completos', () => {
    expect(formatDateShort('2026-11-03T15:00:00-03:00')).toBe('03/11/2026');
  });
});

describe('formatos es-AR', () => {
  it('moneda con punto de miles y coma decimal', () => {
    expect(formatCurrency(4500)).toMatch(/^\$\s4\.500,00$/);
    expect(formatCurrency(1234567.5)).toMatch(/^\$\s1\.234\.567,50$/);
  });
  it('porcentajes con coma decimal', () => {
    expect(formatPercentValue(12.5)).toBe('12,5%');
    expect(formatPercentValue(33.333, 0)).toBe('33%');
    expect(formatPercentValue(-0.04)).toBe('0,0%');
    expect(formatPercent(12.5)).toBe('+12,5%');
    expect(formatPercent(-3)).toBe('-3,0%');
    expect(formatPercent(0)).toBe('0,0%');
  });
  it('montos abreviados de los gráficos', () => {
    expect(formatCurrencyCompact(500)).toBe('$ 500');
    expect(formatCurrencyCompact(1500)).toMatch(/^\$ 1,5 mil$/);
  });
});
