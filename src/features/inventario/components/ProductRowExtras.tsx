import React, { createContext, useContext } from 'react';
import { CalendarClock } from 'lucide-react';
import { describeDaysLeft, formatLotDate } from '@/features/vencimientos/lotStatus';

/**
 * Datos extra de cada fila del catálogo que vienen de otros módulos: próximo vencimiento
 * (Vencimientos) y stock en el depósito que se está mirando (Depósitos). Se pasan por contexto
 * para no atravesar la tabla con props.
 */
export interface ProductRowExtrasValue {
  /** Próximo vencimiento con unidades (fecha ISO) y días que faltan. */
  expiryOf: (productId: string) => { date: string; daysLeft: number; warningDays: number } | null;
  /** Stock en el depósito elegido arriba de la tabla (null = se muestra el total). */
  warehouseStockOf: (productId: string) => { quantity: number; name: string } | null;
  /** Stock en el depósito de esta PC (ajustes y conteos se hacen ahí); null = un solo depósito, vale el total. */
  pcStockOf: (productId: string) => number | null;
}

const NONE: ProductRowExtrasValue = { expiryOf: () => null, warehouseStockOf: () => null, pcStockOf: () => null };
const Ctx = createContext<ProductRowExtrasValue>(NONE);

export const ProductRowExtrasProvider = Ctx.Provider;
export const useProductRowExtras = (): ProductRowExtrasValue => useContext(Ctx);

const fmt = (n: number) => n.toLocaleString('es-AR', { maximumFractionDigits: 2 });

/** "Vence en 18 días (15/12/2026)", en color según cuánto falta. */
export const NextExpiry: React.FC<{ productId: string }> = ({ productId }) => {
  const expiry = useProductRowExtras().expiryOf(productId);
  if (!expiry) return null;
  const tone = expiry.daysLeft < 0 ? 'text-danger' : expiry.daysLeft <= expiry.warningDays ? 'text-warning' : 'text-text-muted';
  return (
    <span className={`inline-flex items-center gap-1 text-[10px] font-medium ${tone}`} title="Próximo vencimiento con stock">
      <CalendarClock size={10} />{describeDaysLeft(expiry.daysLeft)} ({formatLotDate(expiry.date)})
    </span>
  );
};

/** Stock en el depósito elegido, debajo del total. */
export const WarehouseStock: React.FC<{ productId: string; unit: string }> = ({ productId, unit }) => {
  const stock = useProductRowExtras().warehouseStockOf(productId);
  if (!stock) return null;
  return (
    <span className="block mt-0.5 text-[10px] text-text-muted tabular-nums">
      {fmt(stock.quantity)} {unit} en {stock.name}
    </span>
  );
};
