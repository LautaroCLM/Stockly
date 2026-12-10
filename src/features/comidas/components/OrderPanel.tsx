import React, { useState } from 'react';
import { ChefHat, Minus, MessageSquare, Plus, Printer, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AnimatedCurrency } from '@/components/motion/AnimatedCurrency';
import { formatCurrency } from '@/lib/formatters';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';
import type { FoodOrderState } from '../hooks/useFoodOrder';

interface Props {
  order: FoodOrderState;
  /** Con comanda de cocina: aclaraciones, nombre y nota. Sin ella (kiosco): solo líneas y total. */
  kitchen: boolean;
  onSell: () => void;
  /** Hay una comanda anterior para volver a imprimir. */
  onReprint?: () => void;
}

const ICON_BTN = 'w-7 h-7 rounded-md border border-border bg-surface-2 text-text-secondary hover:text-text-primary flex items-center justify-center';

/** Pedido en armado: líneas con cantidad y aclaración, nombre del cliente, nota y botón Vender. */
export const OrderPanel: React.FC<Props> = ({ order, kitchen, onSell, onReprint }) => {
  const [openNote, setOpenNote] = useState<string | null>(null);
  const { lines } = order;
  return (
    <aside aria-label={kitchen ? 'Pedido' : 'Venta'} className="rounded-2xl border border-border bg-surface flex flex-col min-h-[320px] lg:sticky lg:top-4 self-start w-full">
      <div className="p-4 border-b border-border flex items-center justify-between gap-2">
        <h2 className="text-sm font-bold text-text-primary">{kitchen ? 'Pedido' : 'Venta'}</h2>
        <div className="flex items-center gap-1">
          {onReprint && (
            <Button variant="ghost" size="sm" onClick={onReprint}><Printer size={13} /><span>Última comanda</span></Button>
          )}
          <Button variant="ghost" size="sm" disabled={lines.length === 0} onClick={order.clear}><Trash2 size={13} /><span>Limpiar</span></Button>
        </div>
      </div>

      <ul className="flex-1 divide-y divide-border/60 overflow-y-auto max-h-[44vh]">
        {lines.length === 0 && <li className="p-6 text-center text-xs text-text-muted">{kitchen ? 'Tocá un botón para agregar al pedido.' : 'Escaneá un producto o tocá un botón.'}</li>}
        {lines.map((l) => (
          <li key={l.lineId} className="p-3 space-y-2">
            <div className="flex items-start gap-2">
              <span className="flex-1 min-w-0 text-sm text-text-primary leading-snug">
                {l.inKitchen && <ChefHat size={12} className="inline mr-1 text-text-muted" aria-label="Cocina" />}{l.name}
              </span>
              <span className="text-sm font-semibold tabular-nums text-text-primary">{formatCurrency(l.unitPrice * l.quantity)}</span>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" className={ICON_BTN} aria-label={`Quitar una unidad de ${l.name}`} onClick={() => order.setQuantity(l.lineId, l.quantity - 1)}><Minus size={13} /></button>
              <span className="w-7 text-center text-sm font-semibold tabular-nums" aria-label={`Cantidad: ${l.quantity}`}>{l.quantity}</span>
              <button type="button" className={ICON_BTN} aria-label={`Agregar una unidad de ${l.name}`} onClick={() => order.setQuantity(l.lineId, l.quantity + 1)}><Plus size={13} /></button>
              {kitchen && <button type="button" className={`${ICON_BTN} ml-auto ${l.note ? 'text-primary border-primary/40' : ''}`} aria-label={`Aclaración para ${l.name}`}
                onClick={() => setOpenNote(openNote === l.lineId ? null : l.lineId)}><MessageSquare size={13} /></button>}
            </div>
            {kitchen && (openNote === l.lineId || l.note) && (
              <input type="text" value={l.note} maxLength={120} onChange={(e) => order.setNote(l.lineId, e.target.value)} autoFocus={openNote === l.lineId}
                placeholder="Aclaración (ej. sin cebolla)" aria-label={`Aclaración para ${l.name}`} className={CASH_FIELD_CLASS} />
            )}
          </li>
        ))}
      </ul>

      <div className="p-4 border-t border-border space-y-3">
        {kitchen && <>
        <input type="text" value={order.customerName} maxLength={80} onChange={(e) => order.setCustomerName(e.target.value)}
          placeholder="Nombre del cliente (opcional)" aria-label="Nombre del cliente" className={CASH_FIELD_CLASS} />
        <input type="text" value={order.notes} maxLength={300} onChange={(e) => order.setNotes(e.target.value)}
          placeholder="Nota del pedido (opcional)" aria-label="Nota del pedido" className={CASH_FIELD_CLASS} />
        </>}
        <div className="flex items-center justify-between">
          <span className="text-xs text-text-muted">{order.units} {order.units === 1 ? 'unidad' : 'unidades'}</span>
          <span className="text-xl font-bold text-text-primary tabular-nums"><AnimatedCurrency value={order.total} /></span>
        </div>
        <Button size="lg" className="w-full" disabled={lines.length === 0} onClick={onSell}>Vender</Button>
      </div>
    </aside>
  );
};
