import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchMenuOrder, saveMenuOrder, type SavePreferencesResult } from '../api/preferencesApi';

/**
 * Orden del menú de quien usa la app. Mientras carga o si falla, se usa el orden original:
 * ordenar es una comodidad y nunca debe dejar a alguien sin su menú.
 * Los cambios se ven al instante y se deshacen si no se pudieron guardar.
 */
export function useMenuOrder(userId: string) {
  const [order, setOrder] = useState<string[]>([]);
  const currentRef = useRef<string[]>([]);
  currentRef.current = order;

  useEffect(() => {
    let active = true;
    setOrder([]);
    fetchMenuOrder(userId)
      .then((saved) => { if (active) setOrder(saved); })
      .catch(() => { /* sin orden guardado se ve el menú original */ });
    return () => { active = false; };
  }, [userId]);

  const save = useCallback(async (next: string[]): Promise<SavePreferencesResult> => {
    const previous = currentRef.current;
    currentRef.current = next;
    setOrder(next);
    const result = await saveMenuOrder(userId, next);
    if (!result.ok) {
      currentRef.current = previous;
      setOrder(previous);
    }
    return result;
  }, [userId]);

  return { order, save };
}

export type MenuOrderState = ReturnType<typeof useMenuOrder>;
