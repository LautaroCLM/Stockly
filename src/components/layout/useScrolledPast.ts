import { useEffect, useState } from 'react';

/** true cuando la página bajó más de `offset` px: el encabezado esfuma lo que pasa por debajo. */
export function useScrolledPast(offset = 8): boolean {
  const [scrolled, setScrolled] = useState(() => typeof window !== 'undefined' && window.scrollY > offset);
  useEffect(() => {
    const update = () => setScrolled(window.scrollY > offset);
    update();
    window.addEventListener('scroll', update, { passive: true });
    return () => window.removeEventListener('scroll', update);
  }, [offset]);
  return scrolled;
}
