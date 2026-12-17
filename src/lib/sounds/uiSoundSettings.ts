/**
 * Interruptor de los sonidos del modo ultra. Como el modo, es una comodidad de cada equipo:
 * se guarda en el navegador. Vienen encendidos; solo se guarda cuando alguien los apaga.
 */
const STORAGE_KEY = 'stockly_ui_sounds';
const CHANGE_EVENT = 'stockly-sounds-change';

export function readSoundsEnabled(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

export function writeSoundsEnabled(enabled: boolean): void {
  try {
    if (enabled) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, 'off');
  } catch {
    // Sin almacenamiento, el cambio vale solo hasta recargar
  }
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

export const subscribeToSounds = (callback: () => void): (() => void) => {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
};
