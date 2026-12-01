import React, { useState } from 'react';
import { ArrowLeft, Loader2 } from 'lucide-react';
import type { Company } from '@/types';
import { Button } from '@/components/ui/Button';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';
import { formatCurrency } from '@/lib/formatters';
import { useFoodHistory } from '../hooks/useFoodHistory';
import { argentinaDate, dayTotals, resolveDay, type DayChoice } from '../historyModel';
import type { FoodHistoryOrder } from '../types';
import { OrderCard } from './OrderCard';
import { OrderTicketsModal } from './OrderTicketsModal';

interface Props {
  company: Company;
  /** Vuelve a la pestaña de ventas (solo quien puede vender). */
  onBackToCounter?: () => void;
}

const CHOICES: { id: DayChoice; label: string }[] = [
  { id: 'today', label: 'Hoy' },
  { id: 'yesterday', label: 'Ayer' },
  { id: 'custom', label: 'Fecha específica' },
];

/** Historial del mostrador: una caja por venta de comidas del día elegido; al tocarla se ven sus tickets. */
export const FoodHistory: React.FC<Props> = ({ company, onBackToCounter }) => {
  const [choice, setChoice] = useState<DayChoice>('today');
  const [custom, setCustom] = useState(() => argentinaDate());
  const date = resolveDay(choice, custom);
  const { orders, error, isLoading, reload } = useFoodHistory(company.id, date);
  const [selected, setSelected] = useState<FoodHistoryOrder | null>(null);
  const totals = orders ? dayTotals(orders) : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div role="group" aria-label="Día" className="flex gap-2">
            {CHOICES.map((c) => (
              <button key={c.id} type="button" aria-pressed={choice === c.id} onClick={() => setChoice(c.id)}
                className={`px-4 h-9 rounded-lg text-xs font-semibold border transition-colors ${choice === c.id ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-text-secondary border-border hover:text-text-primary'}`}>
                {c.label}
              </button>
            ))}
          </div>
          {choice === 'custom' && (
            <input type="date" value={custom} max={argentinaDate()} aria-label="Elegir fecha" className={`${CASH_FIELD_CLASS} !w-40`}
              onChange={(e) => e.target.value && setCustom(e.target.value)} />
          )}
        </div>
        {onBackToCounter && <Button variant="secondary" onClick={onBackToCounter}><ArrowLeft size={14} /><span>Volver al mostrador</span></Button>}
      </div>

      {totals && orders && orders.length > 0 && (
        <p className="text-xs text-text-secondary" aria-live="polite">
          <strong className="text-text-primary tabular-nums">{totals.count}</strong> {totals.count === 1 ? 'pedido' : 'pedidos'} · total vendido{' '}
          <strong className="text-text-primary tabular-nums">{formatCurrency(totals.total)}</strong>
        </p>
      )}

      {isLoading ? (
        <p className="py-16 text-center text-sm text-text-muted"><Loader2 size={16} className="inline animate-spin mr-2" />Cargando pedidos…</p>
      ) : error ? (
        <EmptyGuide guide="comidas-historial" error={error} onRetry={() => void reload()} />
      ) : orders && orders.length === 0 ? (
        <EmptyGuide guide="comidas-historial" compact />
      ) : (
        <div className="grid gap-3 grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
          {orders?.map((o) => <OrderCard key={o.id} order={o} onOpen={() => setSelected(o)} />)}
        </div>
      )}

      {selected && <OrderTicketsModal order={selected} company={company} onClose={() => setSelected(null)} />}
    </div>
  );
};
