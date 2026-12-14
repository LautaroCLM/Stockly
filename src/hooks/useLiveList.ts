import { useCallback, useEffect, useRef, useState } from 'react';
import { toUserMessage } from '@/lib/errorMessages';
import { useOnDataChange } from '@/features/realtime/hooks/useOnDataChange';
import type { DataTable } from '@/features/realtime/changeBus';

/**
 * Carga una lista y la recarga cuando cambian las tablas indicadas (Realtime).
 * `key` identifica la consulta: si cambia (empresa, período), se vuelve a pedir.
 * Ante un corte breve se conservan los datos ya visibles y se muestra el error.
 */
export function useLiveList<T>(key: string, enabled: boolean, fetcher: () => Promise<T[]>, tables: readonly DataTable[], fallback: string) {
  const [rows, setRows] = useState<T[] | null>(null);
  const [isLoading, setIsLoading] = useState(enabled);
  const [error, setError] = useState<string | null>(null);
  const requestIdRef = useRef(0);
  const fetcherRef = useRef(fetcher);
  fetcherRef.current = fetcher;

  const load = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    if (!enabled) {
      setIsLoading(false);
      return;
    }
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetcherRef.current();
      if (requestId === requestIdRef.current) setRows(data);
    } catch (err) {
      if (requestId === requestIdRef.current) setError(toUserMessage(err, fallback));
    } finally {
      if (requestId === requestIdRef.current) setIsLoading(false);
    }
    // `key` reemplaza a las dependencias del fetcher
  }, [key, enabled, fallback]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    setRows(null);
    void load();
    return () => {
      requestIdRef.current += 1;
    };
  }, [load]);

  useOnDataChange(tables, () => void load());

  return { rows, isLoading, error, reload: load };
}
