import { describe, expect, it } from 'vitest';
import { formatCurrency } from '@/lib/formatters';
import { formatNumericText, parseNumericText } from './countUpText';

describe('parseNumericText', () => {
  it('lee importes en pesos con miles y decimales', () => {
    const shape = parseNumericText(formatCurrency(4560));
    expect(shape?.value).toBe(4560);
    expect(shape?.decimals).toBe(2);
    expect(shape?.grouped).toBe(true);
  });
  it('lee porcentajes, enteros y textos con número en el medio', () => {
    expect(parseNumericText('-92,3%')).toMatchObject({ prefix: '-', value: 92.3, decimals: 1, suffix: '%' });
    expect(parseNumericText('3')).toMatchObject({ value: 3, decimals: 0, grouped: false });
    expect(parseNumericText('12 ventas')).toMatchObject({ value: 12, suffix: ' ventas' });
  });
  it('un texto sin números no se cuenta', () => {
    expect(parseNumericText('...')).toBeNull();
    expect(parseNumericText('Sin datos')).toBeNull();
  });
});

describe('formatNumericText', () => {
  it('al llegar al valor final reproduce exactamente el texto original', () => {
    for (const text of [formatCurrency(1014638.5), formatCurrency(-200), formatCurrency(0), '-92,3%', '3', '1.250 u.']) {
      const shape = parseNumericText(text);
      if (!shape) throw new Error(`no se pudo leer ${text}`);
      expect(formatNumericText(shape, shape.value)).toBe(text);
    }
  });
  it('los valores intermedios mantienen el formato', () => {
    const shape = parseNumericText(formatCurrency(4560));
    if (!shape) throw new Error('no se pudo leer');
    expect(formatNumericText(shape, 1234.5)).toBe(formatCurrency(1234.5));
  });
});
