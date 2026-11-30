import { useCallback, useState } from 'react';
import type { Sale } from '@/features/inventario/types';
import type { PlacedOrder } from '../types';

type Stage = 'kitchen' | 'receipt' | null;

/**
 * Después de cobrar: primero sale la comanda a cocina (si hay algo para cocina) y después se
 * muestra el comprobante del cliente. La última comanda queda disponible para reimprimir.
 */
export function useOrderPrinting() {
  const [stage, setStage] = useState<Stage>(null);
  const [lastOrder, setLastOrder] = useState<PlacedOrder | null>(null);
  const [sale, setSale] = useState<Sale | null>(null);

  const onPlaced = useCallback((order: PlacedOrder, placedSale: Sale) => {
    setLastOrder(order);
    setSale(placedSale);
    setStage(order.kitchen.length > 0 ? 'kitchen' : 'receipt');
  }, []);

  const kitchenDone = useCallback(() => setStage(sale ? 'receipt' : null), [sale]);
  const closeReceipt = useCallback(() => { setStage(null); setSale(null); }, []);
  const reprint = useCallback(() => {
    if (lastOrder && lastOrder.kitchen.length > 0) { setSale(null); setStage('kitchen'); }
  }, [lastOrder]);

  return { stage, lastOrder, sale, onPlaced, kitchenDone, closeReceipt, reprint, canReprint: Boolean(lastOrder && lastOrder.kitchen.length > 0) };
}
