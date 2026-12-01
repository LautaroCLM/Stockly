import type { NavItem, RouteId } from '@/types';
import type { BusinessType } from '@/features/companies/businessTypes';

/** Cuántos accesos caben (el mismo tope que la base). */
export const MAX_SHORTCUTS = 6;

/** El Dashboard no puede ser un acceso: ya se está en él. */
const EXCLUDED: ReadonlySet<RouteId> = new Set<RouteId>(['dashboard']);

/** Accesos que se muestran mientras la persona no eligió los suyos, según el tipo de negocio. */
const GENERAL: readonly RouteId[] = ['inventario', 'caja', 'ventas', 'compras', 'clientes', 'finanzas'];
export const DEFAULT_SHORTCUTS: Record<BusinessType, readonly RouteId[]> = {
  general: GENERAL,
  kiosco: ['inventario', 'caja', 'ventas', 'historial', 'compras', 'gastos'],
  ferreteria: ['inventario', 'documentos', 'ventas', 'compras', 'clientes', 'precios'],
  gastronomia: ['comidas', 'inventario', 'caja', 'ventas', 'compras', 'gastos'],
  constructora: ['documentos', 'compras', 'maquinas', 'gastos', 'clientes', 'finanzas'],
  todo: GENERAL,
};

/** Lo que viene de la base: solo textos, sin repetidos y sin pasar el tope. */
export function parseShortcuts(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return [...new Set(value.filter((v): v is string => typeof v === 'string'))].slice(0, MAX_SHORTCUTS);
}

/** Módulos que se pueden elegir como acceso: los que la persona ve en su menú, menos el Dashboard. */
export function selectableItems(visible: readonly NavItem[]): NavItem[] {
  return visible.filter((item) => !EXCLUDED.has(item.id));
}

/**
 * Accesos a mostrar. Los guardados por la persona mandan (se descarta lo que ya no puede o no quiere ver);
 * sin guardados, los del tipo de negocio. Siempre dentro de lo que `available` permite y hasta el tope.
 */
export function resolveShortcuts(stored: readonly string[], available: readonly NavItem[], type: BusinessType): NavItem[] {
  const byId = new Map(selectableItems(available).map((item) => [item.id as string, item]));
  const pick = (ids: readonly string[]) => ids.flatMap((id) => { const item = byId.get(id); return item ? [item] : []; }).slice(0, MAX_SHORTCUTS);
  const own = pick(stored);
  return own.length > 0 ? own : pick(DEFAULT_SHORTCUTS[type]);
}

/** Agrega al final (si hay lugar y no está) o quita un acceso. */
export function toggleShortcut(current: readonly RouteId[], id: RouteId): RouteId[] {
  if (current.includes(id)) return current.filter((x) => x !== id);
  return current.length >= MAX_SHORTCUTS ? [...current] : [...current, id];
}

/** Mueve un acceso una posición hacia arriba o abajo; en los extremos no cambia nada. */
export function moveShortcut(current: readonly RouteId[], id: RouteId, direction: 'up' | 'down'): RouteId[] {
  const from = current.indexOf(id);
  const to = direction === 'up' ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= current.length) return [...current];
  const next = [...current];
  [next[from], next[to]] = [next[to]!, next[from]!];
  return next;
}
