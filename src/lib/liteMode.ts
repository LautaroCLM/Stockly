/**
 * Modo liviano: quita desenfoques, sombras grandes y animaciones para que la app ande fluida en equipos
 * viejos o de poca memoria. Es una comodidad de cada equipo: se guarda en el navegador, no en la cuenta.
 */
export type LiteSetting = 'auto' | 'on' | 'off';

const STORAGE_KEY = 'stockly_lite_mode';
const CHANGE_EVENT = 'stockly-lite-change';

export interface DeviceInfo {
  /** Núcleos del procesador (navigator.hardwareConcurrency). */
  cores?: number;
  /** Memoria aproximada en GB (navigator.deviceMemory; solo algunos navegadores la informan). */
  memoryGb?: number;
}

/** Equipo justo de recursos: 2 núcleos o menos, o 2 GB de memoria o menos. Sin datos, no se asume nada. */
export function isWeakDevice({ cores, memoryGb }: DeviceInfo): boolean {
  return (cores !== undefined && cores > 0 && cores <= 2) || (memoryGb !== undefined && memoryGb > 0 && memoryGb <= 2);
}

export const isLiteActive = (setting: LiteSetting, weak: boolean): boolean => (setting === 'auto' ? weak : setting === 'on');

export function readDeviceInfo(): DeviceInfo {
  if (typeof navigator === 'undefined') return {};
  const nav = navigator as Navigator & { deviceMemory?: number };
  return { cores: nav.hardwareConcurrency, memoryGb: nav.deviceMemory };
}

export function readLiteSetting(): LiteSetting {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw === 'on' || raw === 'off' ? raw : 'auto';
  } catch {
    return 'auto';
  }
}

export function writeLiteSetting(setting: LiteSetting): void {
  try {
    if (setting === 'auto') localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, setting);
  } catch {
    // Sin almacenamiento, el cambio vale solo hasta recargar
  }
  applyLiteMode();
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

/** ¿Está activo ahora? (según lo elegido y el equipo). */
export const isLiteModeActive = (): boolean => isLiteActive(readLiteSetting(), isWeakDevice(readDeviceInfo()));

/** Pone o quita la clase `lite` de la página (ver index.css). Se llama al arrancar y al cambiar el ajuste. */
export function applyLiteMode(): void {
  document.documentElement.classList.toggle('lite', isLiteModeActive());
}

export const subscribeToLiteMode = (callback: () => void): (() => void) => {
  window.addEventListener(CHANGE_EVENT, callback);
  return () => window.removeEventListener(CHANGE_EVENT, callback);
};
