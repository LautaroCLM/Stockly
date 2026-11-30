import { useCallback, useEffect, useRef, useState } from 'react';
import { toUserMessage } from '@/lib/errorMessages';
import { fetchFoodCatalog } from '../api/foodCatalogApi';
import type { FoodCatalog } from '../types';

/** Productos, combos, grupos y botones del módulo Comidas. `reload` vuelve a leerlos sin borrar lo que ya se ve. */
export function useFoodCatalog(companyId: string, enabled: boolean) {
  const [catalog, setCatalog] = useState<FoodCatalog | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const reload = useCallback(async () => {
    const request = ++requestRef.current;
    setError(null);
    try {
      const next = await fetchFoodCatalog(companyId);
      if (request === requestRef.current) setCatalog(next);
    } catch (err) {
      if (request === requestRef.current) setError(toUserMessage(err, 'No se pudo cargar el módulo de comidas.'));
    } finally {
      if (request === requestRef.current) setIsLoading(false);
    }
  }, [companyId]);

  useEffect(() => {
    setCatalog(null);
    if (!enabled) { setIsLoading(false); return; }
    setIsLoading(true);
    void reload();
    return () => { requestRef.current += 1; };
  }, [companyId, enabled, reload]);

  return { catalog, isLoading, error, reload };
}

export type FoodCatalogState = ReturnType<typeof useFoodCatalog>;
