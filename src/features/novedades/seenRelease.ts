import type { Release } from './types';

/** Clave en localStorage con el id de la última novedad que vio esta PC. */
export const SEEN_RELEASE_KEY = 'stockly.novedades.seen';

/**
 * Novedades que esta PC todavía no vio, de la más nueva a la más vieja (`releases` viene en ese orden).
 * - Sin nada guardado y sin uso previo (Stockly recién instalado acá): ninguna.
 * - Sin nada guardado pero con uso previo (usaba Stockly antes de que existieran las novedades): la más nueva.
 * - Con un id que ya no existe en la lista: solo la más nueva, para no mostrar el historial entero.
 */
export function pendingReleases(releases: readonly Release[], seenId: string | null, usedBefore: boolean): Release[] {
  if (releases.length === 0) return [];
  if (seenId === null) return usedBefore ? releases.slice(0, 1) : [];
  const seenIndex = releases.findIndex((r) => r.id === seenId);
  if (seenIndex === -1) return releases.slice(0, 1);
  return releases.slice(0, seenIndex);
}

/** Hay datos de Stockly en esta PC de antes de las novedades (empresa recordada, avisos borrados, etc.). */
export function hasPreviousUse(keys: readonly string[]): boolean {
  return keys.some((k) => k !== SEEN_RELEASE_KEY && /^stockly[._:-]/.test(k));
}

const storageKeys = (): string[] => {
  const keys: string[] = [];
  for (let i = 0; i < window.localStorage.length; i++) {
    const key = window.localStorage.key(i);
    if (key !== null) keys.push(key);
  }
  return keys;
};

export interface SeenState {
  seenId: string | null;
  usedBefore: boolean;
}

/**
 * Se lee una sola vez al cargar el módulo, antes de que la app guarde algo en esta apertura:
 * así una PC nueva no se confunde con una que ya usaba Stockly.
 */
const initialState: SeenState = (() => {
  try {
    return { seenId: window.localStorage.getItem(SEEN_RELEASE_KEY), usedBefore: hasPreviousUse(storageKeys()) };
  } catch {
    // Almacenamiento bloqueado: se trata como primera vez y no se muestra nada
    return { seenId: null, usedBefore: false };
  }
})();

export const readSeenState = (): SeenState => initialState;

export function writeSeenRelease(id: string): void {
  try {
    window.localStorage.setItem(SEEN_RELEASE_KEY, id);
  } catch {
    // Sin almacenamiento no se puede recordar; no rompe la app
  }
}
