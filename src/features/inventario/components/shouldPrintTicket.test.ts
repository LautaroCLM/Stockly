import { describe, expect, it } from 'vitest';
import { shouldPrintTicket } from './shouldPrintTicket';

const base = { fresh: true, enabled: true, lite: false, reducedMotion: false };

describe('shouldPrintTicket', () => {
  it('anima solo una venta recién hecha con el efecto activo', () => {
    expect(shouldPrintTicket(base)).toBe(true);
    expect(shouldPrintTicket({ ...base, fresh: false })).toBe(false);
    expect(shouldPrintTicket({ ...base, enabled: false })).toBe(false);
  });
  it('no anima en modo liviano ni con "reducir movimiento"', () => {
    expect(shouldPrintTicket({ ...base, lite: true })).toBe(false);
    expect(shouldPrintTicket({ ...base, reducedMotion: true })).toBe(false);
  });
});
