import { describe, expect, it } from 'vitest';
import { NAV_SECTIONS } from '@/components/layout/navSections';
import { GUIDES, emptyVariant } from './emptyGuides';

describe('emptyVariant', () => {
  it('un error de carga manda sobre todo: nunca invita a crear', () => {
    expect(emptyVariant({ hasError: true, isDatasetEmpty: true, canCreate: true })).toBe('error');
  });
  it('con datos pero sin coincidencias, es "sin resultados"', () => {
    expect(emptyVariant({ isDatasetEmpty: false })).toBe('no-results');
  });
  it('sin datos y sin permiso para crear, no ofrece el botón', () => {
    expect(emptyVariant({ isDatasetEmpty: true, canCreate: false })).toBe('no-permission');
  });
  it('sin datos y con permiso (o sin dato de permiso), es la guía de primer paso', () => {
    expect(emptyVariant({ isDatasetEmpty: true, canCreate: true })).toBe('no-data');
    expect(emptyVariant({ isDatasetEmpty: true })).toBe('no-data');
  });
});

describe('GUIDES', () => {
  const routes = new Set<string>(NAV_SECTIONS.flatMap((s) => s.items.map((i) => i.id)));

  it('cada guía tiene título y explica el primer paso', () => {
    for (const [key, guide] of Object.entries(GUIDES)) {
      expect(guide.title.length, key).toBeGreaterThan(5);
      expect(guide.hint.length, key).toBeGreaterThan(20);
    }
  });

  it('los botones que llevan a otra pantalla apuntan a una pantalla que existe', () => {
    for (const [key, guide] of Object.entries(GUIDES)) {
      if (guide.go) expect(routes.has(guide.go.route), key).toBe(true);
    }
  });

  it('las guías con botón principal también dicen qué hacer sin permiso', () => {
    for (const [key, guide] of Object.entries(GUIDES)) {
      if (guide.primary) expect(guide.noPermission, key).toBeTruthy();
    }
  });
});
