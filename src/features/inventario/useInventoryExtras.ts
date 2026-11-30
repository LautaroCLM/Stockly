import { useMemo, useState } from 'react';
import type { StockLotsState } from '@/features/vencimientos/hooks/useStockLots';
import type { WarehousesState } from '@/features/depositos/hooks/useWarehouses';
import { useWarehouseStock } from '@/features/depositos/hooks/useWarehouseStock';
import type { Product } from './types';
import type { ProductRowExtrasValue } from './components/ProductRowExtras';

/**
 * Lo que Vencimientos y Depósitos le agregan a la tabla de productos: próximo vencimiento de cada
 * producto y, si se elige un depósito, solo los productos con stock ahí (y cuánto hay).
 */
export function useInventoryExtras(
  companyId: string,
  products: Product[],
  lotsState: StockLotsState | undefined,
  warehouses: WarehousesState | undefined
) {
  const isMulti = Boolean(warehouses?.isMulti);
  const [viewWarehouseId, setViewWarehouseId] = useState<string | null>(null);
  const stockData = useWarehouseStock(companyId, isMulti);
  const viewed = isMulti ? warehouses?.active.find((w) => w.id === viewWarehouseId) ?? null : null;
  const pcWarehouseId = warehouses?.current?.id ?? null;

  // El primer lote de cada producto es el que vence antes (la lista viene ordenada por fecha)
  const nextLot = useMemo(() => {
    const map = new Map<string, { date: string; daysLeft: number }>();
    for (const lot of lotsState?.lots ?? []) {
      if (lot.expiresOn && lot.daysLeft !== null && !map.has(lot.productId)) map.set(lot.productId, { date: lot.expiresOn, daysLeft: lot.daysLeft });
    }
    return map;
  }, [lotsState?.lots]);

  const extras = useMemo<ProductRowExtrasValue>(() => ({
    expiryOf: (id) => {
      const lot = nextLot.get(id);
      return lot ? { ...lot, warningDays: lotsState?.warningDays ?? 30 } : null;
    },
    warehouseStockOf: (id) => (viewed ? { quantity: stockData.stock?.get(id)?.get(viewed.id) ?? 0, name: viewed.name } : null),
    pcStockOf: (id) => (isMulti && stockData.stock && pcWarehouseId ? stockData.stock.get(id)?.get(pcWarehouseId) ?? 0 : null),
  }), [nextLot, lotsState?.warningDays, viewed, stockData.stock, isMulti, pcWarehouseId]);

  const visibleProducts = useMemo(
    () => (viewed && stockData.stock ? products.filter((p) => (stockData.stock?.get(p.id)?.get(viewed.id) ?? 0) !== 0) : products),
    [products, viewed, stockData.stock]
  );

  return { extras, visibleProducts, isMulti, viewed, setViewWarehouseId, options: warehouses?.active ?? [] };
}
