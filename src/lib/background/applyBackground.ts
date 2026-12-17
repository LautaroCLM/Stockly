import { readBackgroundSetting, subscribeToBackground } from './backgroundSettings';
import { findBackgroundImage } from './catalog';
import { loadCustomImage } from './customImageStore';

let customUrl: string | null = null;
let applyRun = 0;

/** Dirección de la imagen elegida (la propia se lee del equipo), o null para las manchas de color. */
async function resolveImageUrl(choice: string): Promise<string | null> {
  if (choice === 'custom') {
    const blob = await loadCustomImage();
    if (customUrl) URL.revokeObjectURL(customUrl);
    customUrl = blob ? URL.createObjectURL(blob) : null;
    return customUrl;
  }
  return findBackgroundImage(choice)?.src ?? null;
}

/**
 * Pone el fondo elegido en variables de <html> que usa styles/ultraGlass.css:
 * `--ultra-bg-image`, `--ultra-bg-dim` y la clase `has-bg-image`. Solo se ve en modo ultra.
 */
export async function applyBackground(): Promise<void> {
  const run = ++applyRun;
  const { choice, dim } = readBackgroundSetting();
  const url = await resolveImageUrl(choice);
  if (run !== applyRun) return; // Llegó un cambio más nuevo mientras se leía la imagen
  const root = document.documentElement;
  root.style.setProperty('--ultra-bg-dim', String(dim));
  if (url) root.style.setProperty('--ultra-bg-image', `url("${url}")`);
  else root.style.removeProperty('--ultra-bg-image');
  root.classList.toggle('has-bg-image', url !== null);
}

/** Aplica el fondo al arrancar y cada vez que se cambia en Mis preferencias. */
export function installBackground(): void {
  void applyBackground();
  subscribeToBackground(() => void applyBackground());
}
