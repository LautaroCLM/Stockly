import type { NavSection, RouteId } from '@/types';

/** Inicio siempre es la primera entrada de su grupo: no se mueve ni se le pasa por delante. */
export const PINNED_FIRST: RouteId = 'dashboard';

const SECTION_PREFIX = 's:';
const ROUTE_PREFIX = 'r:';
/** Tope que acepta la base (cardinality <= 80). */
export const MAX_MENU_ORDER = 80;

export type Direction = 'up' | 'down';

const sectionKey = (title: string) => `${SECTION_PREFIX}${title}`;
const routeKey = (id: RouteId) => `${ROUTE_PREFIX}${id}`;

/** Lo que viene de la base: solo textos con el formato esperado, sin repetidos. */
export function parseMenuOrder(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  const valid = value.filter((v): v is string => typeof v === 'string' && (v.startsWith(SECTION_PREFIX) || v.startsWith(ROUTE_PREFIX)));
  return [...new Set(valid)].slice(0, MAX_MENU_ORDER);
}

/** Ordena por la posición en la lista guardada; lo que no está (módulos nuevos) queda al final, en su orden original. */
function sortByOrder<T>(items: readonly T[], keyOf: (item: T) => string, order: readonly string[]): T[] {
  const position = new Map(order.map((key, index) => [key, index]));
  return items
    .map((item, original) => ({ item, original, at: position.get(keyOf(item)) ?? Number.POSITIVE_INFINITY }))
    .sort((a, b) => (a.at === b.at ? a.original - b.original : a.at < b.at ? -1 : 1))
    .map((entry) => entry.item);
}

/** Aplica el orden elegido: grupos entre sí y módulos dentro de su grupo (nunca cambian de grupo). */
export function applyMenuOrder(sections: readonly NavSection[], order: readonly string[]): NavSection[] {
  if (order.length === 0) return [...sections];
  return sortByOrder(sections, (s) => sectionKey(s.title), order).map((section) => {
    const sorted = sortByOrder(section.items, (i) => routeKey(i.id), order);
    const pinned = sorted.find((i) => i.id === PINNED_FIRST);
    return { ...section, items: pinned ? [pinned, ...sorted.filter((i) => i !== pinned)] : sorted };
  });
}

/** Lista a guardar con el orden que se está viendo ahora. */
export function serializeMenuOrder(sections: readonly NavSection[]): string[] {
  return sections
    .flatMap((s) => [sectionKey(s.title), ...s.items.map((i) => routeKey(i.id))])
    .slice(0, MAX_MENU_ORDER);
}

function swap<T>(list: readonly T[], from: number, direction: Direction): T[] | null {
  const to = direction === 'up' ? from - 1 : from + 1;
  if (from < 0 || to < 0 || to >= list.length) return null;
  const next = [...list];
  [next[from], next[to]] = [next[to], next[from]];
  return next;
}

/** ¿Se puede mover este grupo en esa dirección? */
export function canMoveSection(sections: readonly NavSection[], title: string, direction: Direction): boolean {
  return swap(sections, sections.findIndex((s) => s.title === title), direction) !== null;
}

/** ¿Se puede mover este módulo dentro de su grupo en esa dirección? */
export function canMoveRoute(sections: readonly NavSection[], id: RouteId, direction: Direction): boolean {
  if (id === PINNED_FIRST) return false;
  const section = sections.find((s) => s.items.some((i) => i.id === id));
  if (!section) return false;
  const index = section.items.findIndex((i) => i.id === id);
  const target = direction === 'up' ? index - 1 : index + 1;
  return target >= 0 && target < section.items.length && section.items[target].id !== PINNED_FIRST;
}

/** Orden nuevo (ya listo para guardar) al mover un grupo. Si no se puede, devuelve null. */
export function moveSection(sections: readonly NavSection[], title: string, direction: Direction): string[] | null {
  const next = swap(sections, sections.findIndex((s) => s.title === title), direction);
  return next ? serializeMenuOrder(next) : null;
}

/** Orden nuevo (ya listo para guardar) al mover un módulo dentro de su grupo. Si no se puede, devuelve null. */
export function moveRoute(sections: readonly NavSection[], id: RouteId, direction: Direction): string[] | null {
  if (!canMoveRoute(sections, id, direction)) return null;
  const next = sections.map((section) => {
    const index = section.items.findIndex((i) => i.id === id);
    if (index < 0) return section;
    return { ...section, items: swap(section.items, index, direction) ?? section.items };
  });
  return serializeMenuOrder(next);
}
