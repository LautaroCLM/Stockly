import { describe, expect, it } from 'vitest';
import { easeOutQuart, elasticFrames, spanAt, type Span } from './elasticSpan';

const A: Span = { top: 0, bottom: 36 };
const B: Span = { top: 200, bottom: 236 };
const T = { lead: 100, trail: 200 };

describe('spanAt', () => {
  it('empieza en el origen y termina en el destino', () => {
    expect(spanAt(A, B, 0, T)).toEqual(A);
    expect(spanAt(A, B, 200, T)).toEqual(B);
    expect(spanAt(A, B, 999, T)).toEqual(B);
  });
  it('bajando, el borde de abajo va adelante y el indicador se estira', () => {
    const mid = spanAt(A, B, 100, T);
    expect(mid.bottom).toBe(B.bottom);
    expect(mid.top).toBeLessThan(B.top);
    expect(mid.bottom - mid.top).toBeGreaterThan(A.bottom - A.top);
  });
  it('subiendo, el borde de arriba va adelante', () => {
    const mid = spanAt(B, A, 100, T);
    expect(mid.top).toBe(A.top);
    expect(mid.bottom).toBeGreaterThan(A.bottom);
  });
  it('nunca se da vuelta (arriba siempre por encima de abajo)', () => {
    for (const s of elasticFrames(A, B, 40, T)) expect(s.top).toBeLessThanOrEqual(s.bottom);
    for (const s of elasticFrames(B, A, 40, T)) expect(s.top).toBeLessThanOrEqual(s.bottom);
  });
});

describe('elasticFrames', () => {
  it('incluye el primer y el último cuadro', () => {
    const frames = elasticFrames(A, B, 10, T);
    expect(frames).toHaveLength(11);
    expect(frames[0]).toEqual(A);
    expect(frames[10]).toEqual(B);
  });
});

describe('easeOutQuart', () => {
  it('va de 0 a 1 y se limita fuera de ese rango', () => {
    expect(easeOutQuart(0)).toBe(0);
    expect(easeOutQuart(1)).toBe(1);
    expect(easeOutQuart(-1)).toBe(0);
    expect(easeOutQuart(2)).toBe(1);
    expect(easeOutQuart(0.5)).toBeGreaterThan(0.5);
  });
});
