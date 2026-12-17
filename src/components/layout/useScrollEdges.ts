import { useCallback, useEffect, useState, type RefObject } from 'react';

/** Si a una lista con scroll le queda contenido arriba o abajo (para esfumar ese borde). */
export function useScrollEdges(ref: RefObject<HTMLElement | null>): { more: { up: boolean; down: boolean }; update: () => void } {
  const [more, setMore] = useState({ up: false, down: false });

  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const up = el.scrollTop > 2;
    const down = el.scrollTop + el.clientHeight < el.scrollHeight - 2;
    setMore((prev) => (prev.up === up && prev.down === down ? prev : { up, down }));
  }, [ref]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    update();
    // Cambia al redimensionar la ventana o al mostrar u ocultar módulos
    const observer = new ResizeObserver(update);
    observer.observe(el);
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    return () => observer.disconnect();
  }, [ref, update]);

  return { more, update };
}

/** Máscara que esfuma el borde de arriba y/o de abajo según haya más contenido de ese lado. */
export const edgeFadeMask = ({ up, down }: { up: boolean; down: boolean }): string =>
  `linear-gradient(to bottom, ${up ? 'transparent' : 'black'}, black 28px, black calc(100% - 28px), ${down ? 'transparent' : 'black'})`;
