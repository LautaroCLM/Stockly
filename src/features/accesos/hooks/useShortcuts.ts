import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchShortcuts, saveShortcuts, type SaveShortcutsResult } from '../api/shortcutsApi';

/**
 * Accesos rápidos de quien usa la app. Mientras carga o si falla, queda vacío y el Dashboard muestra los del
 * tipo de negocio: es una comodidad y nunca debe dejar la pantalla sin accesos.
 * Los cambios se ven al instante y se deshacen si no se pudieron guardar.
 */
export function useShortcuts(userId: string) {
  const [stored, setStored] = useState<string[]>([]);
  const currentRef = useRef<string[]>([]);
  currentRef.current = stored;

  useEffect(() => {
    let active = true;
    setStored([]);
    fetchShortcuts(userId)
      .then((saved) => { if (active) setStored(saved); })
      .catch(() => { /* sin accesos guardados se ven los del tipo de negocio */ });
    return () => { active = false; };
  }, [userId]);

  const save = useCallback(async (next: string[]): Promise<SaveShortcutsResult> => {
    const previous = currentRef.current;
    currentRef.current = next;
    setStored(next);
    const result = await saveShortcuts(userId, next);
    if (!result.ok) {
      currentRef.current = previous;
      setStored(previous);
    }
    return result;
  }, [userId]);

  return { stored, save };
}

export type ShortcutsState = ReturnType<typeof useShortcuts>;
