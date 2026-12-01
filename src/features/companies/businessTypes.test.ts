import { describe, expect, it } from 'vitest';
import { NAV_SECTIONS } from '@/components/layout/navSections';
import { applyHiddenRoutes, canHideRoute } from '@/features/preferencias/hiddenRoutes';
import { parseHiddenRoutes, serializeHiddenRoutes } from '@/features/preferencias/schemas';
import { BUSINESS_TYPES, defaultHiddenRoutes, isBusinessType, toBusinessType } from './businessTypes';

const KNOWN = new Set(NAV_SECTIONS.flatMap((s) => s.items.map((i) => i.id)));

describe('packs de módulos', () => {
  it('todos los módulos de cada pack existen y se pueden ocultar', () => {
    for (const type of BUSINESS_TYPES) {
      for (const route of type.hiddenRoutes) {
        expect(KNOWN.has(route), `${type.id}: ${route}`).toBe(true);
        expect(canHideRoute(route), `${type.id}: ${route}`).toBe(true);
      }
    }
  });
  it('"general" es lo de siempre y "todos" no oculta nada', () => {
    expect([...defaultHiddenRoutes('general')].sort()).toEqual(['atmosferico', 'comidas', 'municipio']);
    expect(defaultHiddenRoutes('todo')).toEqual([]);
  });
  it('cada tipo tiene nombre y descripción, y los ids no se repiten', () => {
    expect(new Set(BUSINESS_TYPES.map((t) => t.id)).size).toBe(BUSINESS_TYPES.length);
    for (const t of BUSINESS_TYPES) {
      expect(t.label.length).toBeGreaterThan(3);
      expect(t.description.length).toBeGreaterThan(10);
    }
  });
  it('un valor desconocido se trata como "general"', () => {
    expect(toBusinessType('inventado')).toBe('general');
    expect(toBusinessType(null)).toBe('general');
    expect(toBusinessType('kiosco')).toBe('kiosco');
    expect(isBusinessType('kiosco')).toBe(true);
  });
  it('la lista de un tipo es siempre la misma (dependencia estable)', () => {
    expect(defaultHiddenRoutes('kiosco')).toBe(defaultHiddenRoutes('kiosco'));
  });
});

describe('menú según el tipo de negocio', () => {
  const ids = (hidden: Set<string>) => applyHiddenRoutes(NAV_SECTIONS, hidden as never).flatMap((s) => s.items.map((i) => i.id));

  it('un kiosco no ve Máquinas ni Comidas; una constructora ve Máquinas y no Comidas', () => {
    const kiosco = ids(new Set(parseHiddenRoutes([], defaultHiddenRoutes('kiosco'))));
    const obra = ids(new Set(parseHiddenRoutes([], defaultHiddenRoutes('constructora'))));
    expect(kiosco).not.toContain('maquinas');
    expect(kiosco).not.toContain('comidas');
    expect(obra).toContain('maquinas');
    expect(obra).toContain('atmosferico');
    expect(obra).not.toContain('comidas');
  });
  it('Inicio y las pantallas principales se ven en todos los tipos', () => {
    for (const type of BUSINESS_TYPES) {
      const visible = ids(new Set(parseHiddenRoutes([], type.hiddenRoutes)));
      for (const route of ['dashboard', 'inventario', 'ventas', 'caja', 'clientes']) expect(visible, `${type.id}: ${route}`).toContain(route);
    }
  });
  it('lo que la persona mostró u ocultó pesa más que el pack', () => {
    const defaults = defaultHiddenRoutes('kiosco');
    // Muestra Máquinas (que el pack oculta) y oculta Gastos (que el pack muestra)
    const stored = serializeHiddenRoutes(['atmosferico', 'municipio', 'comidas', 'gastos'], defaults);
    expect(stored).toEqual(['gastos', 'show:maquinas']);
    expect(parseHiddenRoutes(stored, defaults)).toEqual(['atmosferico', 'comidas', 'gastos', 'municipio']);
  });
  it('si no cambió nada, no se guarda nada', () => {
    const defaults = defaultHiddenRoutes('gastronomia');
    expect(serializeHiddenRoutes([...defaults], defaults)).toEqual([]);
  });
  it('al cambiar de empresa se aplica el pack de la otra, conservando lo propio', () => {
    const stored = ['gastos'];
    expect(parseHiddenRoutes(stored, defaultHiddenRoutes('kiosco'))).toContain('maquinas');
    expect(parseHiddenRoutes(stored, defaultHiddenRoutes('constructora'))).not.toContain('maquinas');
    expect(parseHiddenRoutes(stored, defaultHiddenRoutes('constructora'))).toContain('gastos');
  });
});
