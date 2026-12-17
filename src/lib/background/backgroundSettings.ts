import { findBackgroundImage } from './catalog';

/**
 * Fondo elegido para el modo ultra en este equipo (se guarda en el navegador, como el modo):
 *  - 'none': las manchas de color de siempre;
 *  - el id de un fondo de fábrica;
 *  - 'custom': la imagen propia guardada en este equipo (customImageStore).
 * `dim` es el velo entre la imagen y el vidrio (0 a 0,85): más alto, más se lee el texto.
 */
export interface BackgroundSetting {
  choice: string;
  dim: number;
}

export const DEFAULT_BACKGROUND: BackgroundSetting = { choice: 'none', dim: 0.45 };
export const MAX_DIM = 0.85;

const STORAGE_KEY = 'stockly_ultra_background';
const CHANGE_EVENT = 'stockly-background-change';

const isValidChoice = (choice: unknown): choice is string =>
  typeof choice === 'string' && (choice === 'none' || choice === 'custom' || findBackgroundImage(choice) !== undefined);

/** Valida lo guardado (puede venir de otra versión de la app o estar roto): lo que no sirve vuelve al valor por defecto. */
export function parseBackgroundSetting(raw: string | null): BackgroundSetting {
  if (!raw) return DEFAULT_BACKGROUND;
  try {
    const data: unknown = JSON.parse(raw);
    if (typeof data !== 'object' || data === null) return DEFAULT_BACKGROUND;
    const { choice, dim } = data as Record<string, unknown>;
    return {
      choice: isValidChoice(choice) ? choice : DEFAULT_BACKGROUND.choice,
      dim: typeof dim === 'number' && Number.isFinite(dim) ? Math.min(MAX_DIM, Math.max(0, dim)) : DEFAULT_BACKGROUND.dim,
    };
  } catch {
    return DEFAULT_BACKGROUND;
  }
}

// Se guarda la última lectura: useSyncExternalStore necesita el mismo objeto mientras no cambie
let cachedRaw: string | null | undefined;
let cached: BackgroundSetting = DEFAULT_BACKGROUND;

export function readBackgroundSetting(): BackgroundSetting {
  let raw: string | null = null;
  try {
    raw = localStorage.getItem(STORAGE_KEY);
  } catch {
    // Almacenamiento bloqueado: se usa el valor por defecto
  }
  if (raw !== cachedRaw) {
    cachedRaw = raw;
    cached = parseBackgroundSetting(raw);
  }
  return cached;
}

export function writeBackgroundSetting(next: Partial<BackgroundSetting>): void {
  const value = { ...readBackgroundSetting(), ...next };
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(value));
  } catch {
    // Sin almacenamiento, el cambio vale solo hasta recargar
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const subscribeToBackground = (callback: () => void): (() => void) => {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
};
