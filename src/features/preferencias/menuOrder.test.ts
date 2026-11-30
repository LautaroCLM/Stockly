import { describe, expect, it } from 'vitest';
import type { NavSection } from '@/types';
import { applyMenuOrder, canMoveRoute, canMoveSection, moveRoute, moveSection, parseMenuOrder, serializeMenuOrder } from './menuOrder';

const item = (id: string) => ({ id, label: id, path: `/${id}`, iconName: 'Boxes' }) as NavSection['items'][number];
const SECTIONS: NavSection[] = [
  { title: 'A', items: [item('dashboard'), item('inventario'), item('ventas')] },
  { title: 'B', items: [item('compras'), item('proveedores')] },
  { title: 'C', items: [item('gastos')] },
];
const titles = (s: NavSection[]) => s.map((x) => x.title);
const ids = (s: NavSection[], title: string) => s.find((x) => x.title === title)?.items.map((i) => i.id);

describe('applyMenuOrder', () => {
  it('sin orden guardado deja el menú como viene', () => {
    expect(titles(applyMenuOrder(SECTIONS, []))).toEqual(['A', 'B', 'C']);
  });
  it('ordena grupos y módulos, sin pasar un módulo a otro grupo', () => {
    const result = applyMenuOrder(SECTIONS, ['s:C', 's:A', 's:B', 'r:ventas', 'r:inventario', 'r:proveedores', 'r:compras']);
    expect(titles(result)).toEqual(['C', 'A', 'B']);
    expect(ids(result, 'A')).toEqual(['dashboard', 'ventas', 'inventario']);
    expect(ids(result, 'B')).toEqual(['proveedores', 'compras']);
  });
  it('lo que no está en la lista guardada queda al final de su lugar', () => {
    const result = applyMenuOrder(SECTIONS, ['s:B', 'r:proveedores']);
    expect(titles(result)).toEqual(['B', 'A', 'C']);
    expect(ids(result, 'B')).toEqual(['proveedores', 'compras']);
  });
  it('ignora entradas de módulos o grupos que ya no existen', () => {
    expect(titles(applyMenuOrder(SECTIONS, ['s:Z', 'r:nada', 's:B']))).toEqual(['B', 'A', 'C']);
  });
  it('Inicio queda siempre primero en su grupo', () => {
    expect(ids(applyMenuOrder(SECTIONS, ['r:ventas', 'r:dashboard', 'r:inventario']), 'A')).toEqual(['dashboard', 'ventas', 'inventario']);
  });
});

describe('mover', () => {
  it('sube y baja grupos', () => {
    const order = moveSection(SECTIONS, 'B', 'up');
    expect(titles(applyMenuOrder(SECTIONS, order ?? []))).toEqual(['B', 'A', 'C']);
    expect(moveSection(SECTIONS, 'A', 'up')).toBeNull();
    expect(canMoveSection(SECTIONS, 'C', 'down')).toBe(false);
    expect(canMoveSection(SECTIONS, 'A', 'down')).toBe(true);
  });
  it('sube y baja módulos dentro de su grupo', () => {
    const order = moveRoute(SECTIONS, 'ventas', 'up');
    expect(ids(applyMenuOrder(SECTIONS, order ?? []), 'A')).toEqual(['dashboard', 'ventas', 'inventario']);
    expect(moveRoute(SECTIONS, 'proveedores', 'down')).toBeNull();
    expect(moveRoute(SECTIONS, 'gastos', 'up')).toBeNull();
  });
  it('Inicio no se mueve y nadie le pasa por delante', () => {
    expect(canMoveRoute(SECTIONS, 'dashboard', 'down')).toBe(false);
    expect(canMoveRoute(SECTIONS, 'inventario', 'up')).toBe(false);
  });
  it('mover dos veces seguidas acumula los cambios', () => {
    const first = applyMenuOrder(SECTIONS, moveRoute(SECTIONS, 'ventas', 'up') ?? []);
    const second = applyMenuOrder(first, moveSection(first, 'C', 'up') ?? []);
    expect(titles(second)).toEqual(['A', 'C', 'B']);
    expect(ids(second, 'A')).toEqual(['dashboard', 'ventas', 'inventario']);
  });
});

describe('parseMenuOrder / serializeMenuOrder', () => {
  it('descarta valores inválidos y repetidos', () => {
    expect(parseMenuOrder(['s:A', 'x', 3, 's:A', 'r:ventas'])).toEqual(['s:A', 'r:ventas']);
    expect(parseMenuOrder(null)).toEqual([]);
  });
  it('lo serializado vuelve igual al leerlo', () => {
    const saved = serializeMenuOrder(SECTIONS);
    expect(parseMenuOrder(saved)).toEqual(saved);
  });
});
