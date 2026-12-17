import { flushSync } from 'react-dom';
import { isUltraModeActive } from '@/lib/liteMode';
import { prefersReducedMotion } from '@/lib/cartEffects';

/** Clase que nombra el área de contenido como grupo "page" solo durante el cambio (ver index.css). */
const ACTIVE_CLASS = 'page-transition';

/**
 * Cambio de pantalla del modo ultra: la pantalla que se va se desvanece con un leve desenfoque
 * mientras la nueva entra escalonada (PageEnter). Usa transiciones de vista del navegador:
 * es una foto de la pantalla vieja animada por la placa de video, sin trabajo extra de React.
 *
 * Fuera del modo ultra, con "reducir movimiento" o sin soporte del navegador, cambia directo.
 * `apply` debe cambiar la pantalla con un setState: se aplica de forma síncrona dentro de la transición.
 */
export function transitionPage(apply: () => void): void {
  if (!isUltraModeActive() || prefersReducedMotion() || typeof document.startViewTransition !== 'function') {
    apply();
    return;
  }
  const root = document.documentElement;
  root.classList.add(ACTIVE_CLASS);
  try {
    const transition = document.startViewTransition(() => flushSync(apply));
    void transition.finished.finally(() => root.classList.remove(ACTIVE_CLASS));
  } catch {
    // Otra transición en curso o el navegador la rechazó: la pantalla cambia igual
    root.classList.remove(ACTIVE_CLASS);
    apply();
  }
}
