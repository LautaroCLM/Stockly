import { describe, expect, it } from 'vitest';
import { resolveSound } from './clickSounds';
import { isUiSound } from './ui';

describe('resolveSound', () => {
  it('sin pedido explícito, un botón suena como tap y un interruptor como toggle', () => {
    expect(resolveSound(undefined, false)).toBe('tap');
    expect(resolveSound(null, true)).toBe('toggle');
  });
  it('data-sound elige el sonido o lo silencia', () => {
    expect(resolveSound('nav', false)).toBe('nav');
    expect(resolveSound('success', true)).toBe('success');
    expect(resolveSound('none', false)).toBeNull();
  });
  it('un valor desconocido se ignora', () => {
    expect(resolveSound('raro', false)).toBe('tap');
  });
});

describe('isUiSound', () => {
  it('solo acepta los sonidos que existen', () => {
    expect(isUiSound('tap')).toBe(true);
    expect(isUiSound('boom')).toBe(false);
  });
});
