export interface ViewportInfo {
  innerWidth: number;
  innerHeight: number;
  screenWidth: number;
  screenHeight: number;
  /** El navegador reporta un elemento en pantalla completa (API de Fullscreen). */
  hasFullscreenElement: boolean;
}

/** Diferencia tolerada (px) por redondeos de escala de pantalla. */
const TOLERANCE = 2;

/**
 * ¿La ventana ocupa toda la pantalla (F11 real)? Sirve para el navegador y para la app de escritorio:
 * en ambos, F11 hace que el contenido mida igual que la pantalla. Una ventana maximizada no cuenta,
 * porque deja la barra de tareas y el título de Windows.
 */
export function isFullscreenViewport(v: ViewportInfo): boolean {
  if (v.hasFullscreenElement) return true;
  return v.screenWidth > 0 && v.screenHeight > 0
    && Math.abs(v.innerWidth - v.screenWidth) <= TOLERANCE
    && Math.abs(v.innerHeight - v.screenHeight) <= TOLERANCE;
}
