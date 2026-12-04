import { describe, expect, it } from 'vitest';
import { hasPreviousUse, pendingReleases, SEEN_RELEASE_KEY } from './seenRelease';
import { RELEASES } from './releases';
import type { Release } from './types';

const release = (id: string): Release => ({ id, date: id, title: `Versión ${id}`, items: [] });
const list = [release('c'), release('b'), release('a')];

describe('pendingReleases', () => {
  it('en una PC nueva no muestra nada', () => {
    expect(pendingReleases(list, null, false)).toEqual([]);
  });

  it('a quien ya usaba Stockly le muestra solo la más nueva', () => {
    expect(pendingReleases(list, null, true).map((r) => r.id)).toEqual(['c']);
  });

  it('si ya vio la última, no muestra nada', () => {
    expect(pendingReleases(list, 'c', true)).toEqual([]);
  });

  it('muestra solo las que no vio, de la más nueva a la más vieja', () => {
    expect(pendingReleases(list, 'a', true).map((r) => r.id)).toEqual(['c', 'b']);
  });

  it('con un id desconocido muestra solo la más nueva', () => {
    expect(pendingReleases(list, 'borrada', false).map((r) => r.id)).toEqual(['c']);
  });

  it('sin novedades cargadas no muestra nada', () => {
    expect(pendingReleases([], 'a', true)).toEqual([]);
  });
});

describe('hasPreviousUse', () => {
  it('reconoce datos guardados por Stockly', () => {
    expect(hasPreviousUse(['stockly_active_company_id_v2:abc'])).toBe(true);
    expect(hasPreviousUse(['stockly:invoice-format'])).toBe(true);
  });

  it('ignora la propia marca de novedades y claves ajenas', () => {
    expect(hasPreviousUse([SEEN_RELEASE_KEY, 'sb-xyz-auth-token', 'theme'])).toBe(false);
    expect(hasPreviousUse([])).toBe(false);
  });
});

describe('RELEASES', () => {
  it('tiene ids únicos y va de la más nueva a la más vieja', () => {
    const ids = RELEASES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
    const dates = RELEASES.map((r) => r.date);
    expect([...dates].sort().reverse()).toEqual(dates);
  });

  it('cada novedad tiene al menos un punto con texto', () => {
    for (const r of RELEASES) {
      expect(r.items.length).toBeGreaterThan(0);
      for (const item of r.items) expect(item.title.trim() && item.detail.trim()).toBeTruthy();
    }
  });
});
