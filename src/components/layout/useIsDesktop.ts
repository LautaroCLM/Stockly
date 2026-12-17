import { useEffect, useState } from 'react';

/** Mismo corte que `lg:` de Tailwind: desde acá el menú lateral queda fijo en vez de desplegable. */
const DESKTOP_QUERY = '(min-width: 1024px)';

const matches = (): boolean => window.matchMedia(DESKTOP_QUERY).matches;

/** ¿La pantalla es grande (PC)? Se actualiza al cambiar el tamaño de la ventana. */
export function useIsDesktop(): boolean {
  const [isDesktop, setIsDesktop] = useState(matches);

  useEffect(() => {
    const media = window.matchMedia(DESKTOP_QUERY);
    const update = () => setIsDesktop(media.matches);
    media.addEventListener('change', update);
    update();
    return () => media.removeEventListener('change', update);
  }, []);

  return isDesktop;
}
