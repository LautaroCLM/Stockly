import { describe, expect, it } from 'vitest';
import type { NavItem, RouteId } from '@/types';
import { BUSINESS_TYPES } from '@/features/companies/businessTypes';
import { NAV_SECTIONS } from '@/components/layout/navSections';
import { DEFAULT_SHORTCUTS, MAX_SHORTCUTS, moveShortcut, parseShortcuts, resolveShortcuts, selectableItems, toggleShortcut } from './shortcutsLogic';

const item = (id: RouteId): NavItem => ({ id, label: id, path: `/${id}`, iconName: 'Boxes' });
const all = NAV_SECTIONS.flatMap((s) => s.items);

describe('accesos rápidos', () => {
  it('sin accesos propios usa los del tipo de negocio, solo los que la persona ve', () => {
    const visible = (['dashboard', 'inventario', 'caja', 'ventas'] as RouteId[]).map(item);
    expect(resolveShortcuts([], visible, 'general').map((i) => i.id)).toEqual(['inventario', 'caja', 'ventas']);
  });

  it('los accesos propios mandan y respetan el orden elegido', () => {
    const visible = all.filter((i) => ['dashboard', 'compras', 'ventas', 'caja'].includes(i.id));
    expect(resolveShortcuts(['caja', 'compras'], visible, 'kiosco').map((i) => i.id)).toEqual(['caja', 'compras']);
  });

  it('se descarta lo que ya no se ve (permisos o módulo oculto), lo desconocido y el Dashboard', () => {
    const visible = (['dashboard', 'ventas'] as RouteId[]).map(item);
    expect(resolveShortcuts(['finanzas', 'dashboard', 'no-existe', 'ventas'], visible, 'general').map((i) => i.id)).toEqual(['ventas']);
  });

  it('si ninguno de los guardados se puede mostrar, vuelve a los del tipo de negocio', () => {
    const visible = (['dashboard', 'inventario'] as RouteId[]).map(item);
    expect(resolveShortcuts(['finanzas'], visible, 'general').map((i) => i.id)).toEqual(['inventario']);
  });

  it('nunca pasa del tope ni devuelve nada si no hay módulos', () => {
    expect(resolveShortcuts(all.map((i) => i.id), all, 'general')).toHaveLength(MAX_SHORTCUTS);
    expect(resolveShortcuts([], [], 'general')).toEqual([]);
  });

  it('los accesos por defecto de cada tipo existen en el menú, sin repetir ni pasar el tope', () => {
    const ids = new Set<string>(all.map((i) => i.id));
    for (const t of BUSINESS_TYPES) {
      const defaults = DEFAULT_SHORTCUTS[t.id];
      expect(defaults.length).toBeLessThanOrEqual(MAX_SHORTCUTS);
      expect(new Set(defaults).size).toBe(defaults.length);
      for (const id of defaults) {
        expect(ids.has(id)).toBe(true);
        // no proponer módulos que ese tipo de negocio oculta por defecto
        expect(t.hiddenRoutes).not.toContain(id);
      }
    }
  });

  it('lo que viene de la base se limpia', () => {
    expect(parseShortcuts(['a', 'a', 5, null, 'b'])).toEqual(['a', 'b']);
    expect(parseShortcuts('x')).toEqual([]);
    expect(parseShortcuts(Array.from({ length: 9 }, (_, i) => `r${i}`))).toHaveLength(MAX_SHORTCUTS);
  });

  it('agregar, quitar y mover', () => {
    expect(toggleShortcut(['caja'], 'ventas')).toEqual(['caja', 'ventas']);
    expect(toggleShortcut(['caja', 'ventas'], 'caja')).toEqual(['ventas']);
    const full: RouteId[] = ['inventario', 'caja', 'ventas', 'compras', 'clientes', 'finanzas'];
    expect(toggleShortcut(full, 'gastos')).toEqual(full);
    expect(moveShortcut(['caja', 'ventas', 'compras'], 'ventas', 'up')).toEqual(['ventas', 'caja', 'compras']);
    expect(moveShortcut(['caja', 'ventas'], 'caja', 'up')).toEqual(['caja', 'ventas']);
    expect(moveShortcut(['caja', 'ventas'], 'ventas', 'down')).toEqual(['caja', 'ventas']);
  });

  it('el Dashboard no se puede elegir', () => {
    expect(selectableItems([item('dashboard'), item('caja')]).map((i) => i.id)).toEqual(['caja']);
  });
});
