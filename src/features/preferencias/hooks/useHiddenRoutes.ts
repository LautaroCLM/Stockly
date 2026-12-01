import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { toUserMessage } from '@/lib/errorMessages';
import type { RouteId } from '@/types';
import { fetchStoredHiddenRoutes, saveStoredHiddenRoutes, type SavePreferencesResult } from '../api/preferencesApi';
import { OPT_IN_ROUTES } from '../hiddenRoutes';
import { parseHiddenRoutes, serializeHiddenRoutes } from '../schemas';

/**
 * Módulos ocultos del menú de quien usa la app: lo que ocultó o mostró la persona, sobre lo que viene
 * oculto por defecto según el tipo de negocio de la empresa (`defaults`, siempre la misma lista por tipo).
 * Mientras carga o si falla, rige el valor por defecto: ocultar es una comodidad y nunca debe dejar a
 * alguien sin su menú. Los cambios se aplican al instante y se deshacen si no se pudieron guardar.
 */
export function useHiddenRoutes(userId: string, defaults: readonly RouteId[] = OPT_IN_ROUTES) {
  // Lo guardado de la persona (ocultados y "show:"); vacío mientras carga
  const [stored, setStored] = useState<string[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);
    fetchStoredHiddenRoutes(userId)
      .then((value) => {
        if (requestId === requestIdRef.current) setStored(value);
      })
      .catch((err: unknown) => {
        if (requestId === requestIdRef.current) setError(toUserMessage(err, 'No se pudieron cargar tus preferencias.'));
      })
      .finally(() => {
        if (requestId === requestIdRef.current) setIsLoading(false);
      });
    return () => {
      requestIdRef.current += 1;
    };
  }, [userId]);

  // Lo vigente vive también en una referencia: así "Deshacer" (que se llama más tarde) no usa una copia vieja
  const currentRef = useRef<string[]>([]);
  currentRef.current = stored;

  const save = useCallback(
    async (next: RouteId[]): Promise<SavePreferencesResult> => {
      const previous = currentRef.current;
      const nextStored = serializeHiddenRoutes(next, defaults);
      currentRef.current = nextStored;
      setStored(nextStored);
      const result = await saveStoredHiddenRoutes(userId, nextStored);
      if (!result.ok) {
        currentRef.current = previous;
        setStored(previous);
      }
      return result;
    },
    [userId, defaults]
  );

  const hidden = useMemo(() => parseHiddenRoutes(stored, defaults), [stored, defaults]);
  const hiddenSet = useMemo(() => new Set(hidden), [hidden]);

  return { hidden, hiddenSet, isLoading, error, save };
}

export type HiddenRoutesState = ReturnType<typeof useHiddenRoutes>;
