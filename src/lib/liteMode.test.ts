import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { isLiteActive, isWeakDevice, readLiteSetting } from './liteMode';

describe('isWeakDevice', () => {
  it('detecta equipos con 2 núcleos o menos, o 2 GB o menos', () => {
    expect(isWeakDevice({ cores: 2 })).toBe(true);
    expect(isWeakDevice({ cores: 8, memoryGb: 2 })).toBe(true);
    expect(isWeakDevice({ cores: 1, memoryGb: 8 })).toBe(true);
  });
  it('un equipo normal o sin datos no se considera justo', () => {
    expect(isWeakDevice({ cores: 4, memoryGb: 4 })).toBe(false);
    expect(isWeakDevice({ cores: 8 })).toBe(false);
    expect(isWeakDevice({})).toBe(false);
    expect(isWeakDevice({ cores: 0, memoryGb: 0 })).toBe(false);
  });
});

describe('isLiteActive', () => {
  it('automático sigue al equipo; encendido y apagado mandan sobre él', () => {
    expect(isLiteActive('auto', true)).toBe(true);
    expect(isLiteActive('auto', false)).toBe(false);
    expect(isLiteActive('on', false)).toBe(true);
    expect(isLiteActive('off', true)).toBe(false);
    expect(isLiteActive('ultra', true)).toBe(false);
  });
});

describe('readLiteSetting', () => {
  const store = new Map<string, string>();
  beforeEach(() => {
    store.clear();
    vi.stubGlobal('localStorage', { getItem: (k: string) => store.get(k) ?? null, setItem: (k: string, v: string) => void store.set(k, v), removeItem: (k: string) => void store.delete(k) });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('sin nada guardado es automático', () => {
    expect(readLiteSetting()).toBe('auto');
  });
  it('lee lo guardado y descarta valores raros', () => {
    store.set('stockly_lite_mode', 'on');
    expect(readLiteSetting()).toBe('on');
    store.set('stockly_lite_mode', 'ultra');
    expect(readLiteSetting()).toBe('ultra');
    store.set('stockly_lite_mode', 'cualquiera');
    expect(readLiteSetting()).toBe('auto');
  });
  it('si el almacenamiento está bloqueado no rompe', () => {
    vi.stubGlobal('localStorage', { getItem: () => { throw new Error('x'); } });
    expect(readLiteSetting()).toBe('auto');
  });
});
