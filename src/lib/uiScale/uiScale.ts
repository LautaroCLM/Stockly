/**
 * "Tamaño de la interfaz" (Mis preferencias): agranda o achica textos, botones y espacios en este equipo.
 * Cambia el tamaño de letra base de <html>; como la app mide casi todo en rem, todo crece en proporción
 * (los bordes de 1px quedan finos). Es independiente del zoom del navegador (Ctrl + ruedita).
 */
export const UI_SCALE_STEPS = [90, 100, 110, 125, 140, 150] as const;
export type UiScale = (typeof UI_SCALE_STEPS)[number];
export const DEFAULT_UI_SCALE: UiScale = 100;

const STORAGE_KEY = 'stockly_ui_scale';
const CHANGE_EVENT = 'stockly-ui-scale-change';

const isUiScale = (value: number): value is UiScale => (UI_SCALE_STEPS as readonly number[]).includes(value);

/** Lo guardado, validado: cualquier valor que no sea un paso conocido vuelve al 100%. */
export function parseUiScale(raw: string | null): UiScale {
  const value = Number(raw);
  return raw !== null && isUiScale(value) ? value : DEFAULT_UI_SCALE;
}

/** El paso siguiente (+1) o anterior (−1); en los extremos se queda donde está. */
export function stepUiScale(current: UiScale, direction: 1 | -1): UiScale {
  const index = UI_SCALE_STEPS.indexOf(current);
  const next = Math.min(UI_SCALE_STEPS.length - 1, Math.max(0, index + direction));
  return UI_SCALE_STEPS[next];
}

export function readUiScale(): UiScale {
  try {
    return parseUiScale(localStorage.getItem(STORAGE_KEY));
  } catch {
    return DEFAULT_UI_SCALE;
  }
}

/** Aplica el tamaño a <html> (100% deja el tamaño del navegador tal cual). */
export function applyUiScale(scale: UiScale = readUiScale()): void {
  document.documentElement.style.fontSize = scale === DEFAULT_UI_SCALE ? '' : `${scale}%`;
}

export function writeUiScale(scale: UiScale): void {
  try {
    localStorage.setItem(STORAGE_KEY, String(scale));
  } catch {
    // Sin almacenamiento, el cambio vale solo hasta recargar
  }
  applyUiScale(scale);
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const subscribeToUiScale = (callback: () => void): (() => void) => {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
};
