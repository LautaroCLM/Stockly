import React from 'react';
import { CalendarCheck } from 'lucide-react';
import { formatCurrency, formatDateShort } from '@/lib/formatters';
import { fromHundredths, toHundredths } from '@/lib/decimal';
import { groupUpcoming, orderBalance, UPCOMING_LABELS } from '../serviceMath';
import type { UpcomingGroup } from '../serviceMath';
import type { ServiceOrder } from '../types';

interface UpcomingTabProps {
  orders: ServiceOrder[];
  today: string;
  onPay: (order: ServiceOrder) => void;
}

const GROUP_TONE: Record<UpcomingGroup, string> = {
  vencidos: 'text-danger',
  semana: 'text-amber-400',
  mes: 'text-text-primary',
  despues: 'text-text-secondary',
  sin_fecha: 'text-text-muted',
};

const describe = (o: ServiceOrder) =>
  o.kind === 'atmosferico'
    ? [o.clientName, o.address].filter(Boolean).join(' · ')
    : [o.expedientNumber && `Exp. ${o.expedientNumber}`, o.purchaseOrder && `OC ${o.purchaseOrder}`, o.clientName].filter(Boolean).join(' · ');

/** Próximos cobros: lo pendiente agrupado por fecha estimada de cobro, con lo vencido primero. */
export const UpcomingTab: React.FC<UpcomingTabProps> = ({ orders, today, onPay }) => {
  const groups = groupUpcoming(orders, today);
  const keys = (Object.keys(groups) as UpcomingGroup[]).filter((k) => groups[k].length > 0);

  if (keys.length === 0) {
    return (
      <div className="py-12 flex flex-col items-center gap-2 text-xs text-text-muted">
        <CalendarCheck size={28} className="text-emerald-400" />
        <span>No hay nada pendiente de cobro.</span>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {keys.map((key) => {
        const total = fromHundredths(groups[key].reduce((acc, o) => acc + toHundredths(orderBalance(o)), 0));
        return (
          <section key={key} className="rounded-xl border border-border bg-surface">
            <header className="flex items-baseline justify-between gap-2 px-4 py-2.5 border-b border-border">
              <h2 className={`text-sm font-bold ${GROUP_TONE[key]}`}>{UPCOMING_LABELS[key]} <span className="text-text-muted font-normal">({groups[key].length})</span></h2>
              <span className={`text-sm font-bold tabular-nums ${GROUP_TONE[key]}`}>{formatCurrency(total)}</span>
            </header>
            <ul className="divide-y divide-border/60 text-xs">
              {groups[key].map((o) => (
                <li key={o.id}>
                  <button type="button" onClick={() => onPay(o)} className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-surface-2/60">
                    <span className="font-mono font-semibold text-text-primary w-12">#{o.number}</span>
                    <span className="w-24 text-text-secondary">{o.dueDate ? formatDateShort(o.dueDate) : '—'}</span>
                    <span className="flex-1 text-text-secondary truncate">{describe(o) || o.description || '—'}</span>
                    <span className="tabular-nums font-bold text-danger">{formatCurrency(orderBalance(o))}</span>
                  </button>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
};
