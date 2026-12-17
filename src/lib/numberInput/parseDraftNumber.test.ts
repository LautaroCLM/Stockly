import { describe, expect, it } from 'vitest';
import { parseDraftNumber } from './parseDraftNumber';

describe('parseDraftNumber', () => {
  it('lee enteros y decimales con coma o punto', () => {
    expect(parseDraftNumber('20')).toBe(20);
    expect(parseDraftNumber('2,5')).toBe(2.5);
    expect(parseDraftNumber(' 1.25 ')).toBe(1.25);
  });
  it('devuelve null si está vacío o no es un número', () => {
    expect(parseDraftNumber('')).toBeNull();
    expect(parseDraftNumber('   ')).toBeNull();
    expect(parseDraftNumber('abc')).toBeNull();
    expect(parseDraftNumber('1,2,3')).toBeNull();
  });
  it('ajusta al rango y redondea si solo admite enteros', () => {
    expect(parseDraftNumber('0', { min: 1 })).toBe(1);
    expect(parseDraftNumber('150', { max: 100 })).toBe(100);
    expect(parseDraftNumber('3,6', { integer: true })).toBe(4);
  });
});
