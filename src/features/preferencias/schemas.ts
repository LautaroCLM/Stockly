import type { RouteId } from '@/types';
import { NAV_SECTIONS } from '@/components/layout/navSections';
import { OPT_IN_ROUTES } from './hiddenRoutes';

const KNOWN_ROUTES: ReadonlySet<string> = new Set(NAV_SECTIONS.flatMap((s) => s.items.map((i) => i.id)));

const isKnownRoute = (value: unknown): value is RouteId => typeof value === 'string' && KNOWN_ROUTES.has(value);

/** Marca guardada para un módulo que viene oculto y la persona mostró (ej. "show:municipio"). */
const SHOW_PREFIX = 'show:';

/** Lo que viene de la base, limpio: solo textos (cualquier otra cosa se descarta). */
export function parseStoredRoutes(value: unknown): string[] {
  return Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];
}

/**
 * Módulos ocultos de una persona: los que vienen ocultos por defecto (`defaults`, según el tipo de negocio),
 * salvo los que ella mostró ("show:"), más los que ella ocultó. Un módulo que ya no existe en la app
 * (por ejemplo, uno renombrado) o un valor inválido se descarta en vez de romper el menú.
 */
export function parseHiddenRoutes(value: unknown, defaults: readonly RouteId[] = OPT_IN_ROUTES): RouteId[] {
  const stored = parseStoredRoutes(value);
  const shown = new Set(stored.filter((v) => v.startsWith(SHOW_PREFIX)).map((v) => v.slice(SHOW_PREFIX.length)));
  const hidden = new Set<RouteId>(defaults.filter((route) => !shown.has(route)));
  for (const route of stored.filter(isKnownRoute)) hidden.add(route);
  return [...hidden].sort();
}

/**
 * Lo que se guarda: solo lo que la persona cambió respecto del valor por defecto. Un módulo oculto
 * que no viene oculto se guarda tal cual; uno que viene oculto y ella mostró, como "show:".
 */
export function serializeHiddenRoutes(hidden: readonly RouteId[], defaults: readonly RouteId[] = OPT_IN_ROUTES): string[] {
  const hiddenSet = new Set(hidden);
  const defaultSet = new Set(defaults);
  const hiddenByPerson = [...hiddenSet].filter((r) => !defaultSet.has(r));
  const shownByPerson = defaults.filter((r) => !hiddenSet.has(r)).map((r) => `${SHOW_PREFIX}${r}`);
  return [...hiddenByPerson, ...shownByPerson].sort();
}
