import { useCallback, useEffect, useRef, useState } from 'react';
import { toUserMessage } from '@/lib/errorMessages';
import { fetchFoodOrders } from '../api/foodHistoryApi';
import type { FoodHistoryOrder } from '../types';

/** Pedidos de comidas del día elegido. Al cambiar de día se vuelve a leer; la respuesta vieja se ignora. */
export function useFoodHistory(companyId: string, date: string) {
  const [orders, setOrders] = useState<FoodHistoryOrder[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requestRef = useRef(0);

  const load = useCallback(async () => {
    const request = ++requestRef.current;
    setError(null);
    try {
      const next = await fetchFoodOrders(companyId, date);
      if (request === requestRef.current) setOrders(next);
    } catch (err) {
      if (request === requestRef.current) setError(toUserMessage(err, 'No se pudo cargar el historial del mostrador.'));
    }
  }, [companyId, date]);

  useEffect(() => {
    setOrders(null);
    void load();
    return () => { requestRef.current += 1; };
  }, [load]);

  return { orders, error, isLoading: orders === null && error === null, reload: load };
}
