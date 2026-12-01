import React from 'react';
import { Ban, ChefHat } from 'lucide-react';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { paymentMethodLabel } from '@/features/inventario/paymentMethods';
import { orderTitle } from '../historyModel';
import type { FoodHistoryOrder } from '../types';

interface Props {
  order: FoodHistoryOrder;
  onOpen: () => void;
}

/** Una venta del mostrador: título, fecha y hora, total y cómo se pagó. Al tocarla se abre el ticket. */
export const OrderCard: React.FC<Props> = ({ order, onOpen }) => {
  const cancelled = order.sale?.status === 'anulada';
  const methods = [...new Set((order.sale?.payments ?? []).map((p) => paymentMethodLabel(p.method)))].join(' + ');
  return (
    <button type="button" onClick={onOpen} aria-label={`Ver el ticket de ${orderTitle(order)}`}
      className={`text-left rounded-xl border bg-surface p-4 space-y-2 transition-colors hover:border-primary/60 hover:bg-surface-2 ${cancelled ? 'border-danger/30 opacity-70' : 'border-border'}`}>
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-bold text-text-primary leading-snug break-words">{orderTitle(order)}</h3>
        {cancelled && <span className="shrink-0 inline-flex items-center gap-1 text-[10px] font-semibold text-danger"><Ban size={11} />Anulada</span>}
      </div>
      <p className="text-[11px] text-text-muted">{formatDateTime(order.createdAt)}</p>
      <div className="flex items-end justify-between gap-2 pt-1">
        <span className={`text-lg font-bold tabular-nums ${cancelled ? 'line-through text-text-muted' : 'text-primary'}`}>
          {order.sale ? formatCurrency(order.sale.total) : '—'}
        </span>
        <span className="flex items-center gap-1.5 text-[11px] text-text-muted truncate">
          {order.kitchen.length > 0 && <ChefHat size={12} aria-label="Con comanda de cocina" />}{methods}
        </span>
      </div>
    </button>
  );
};
