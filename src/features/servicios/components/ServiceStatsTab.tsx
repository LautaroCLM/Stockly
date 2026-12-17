import React from 'react';
import { useChartMotion } from '@/lib/motion/useChartMotion';
import { CountUpText } from '@/components/motion/CountUpText';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '@/lib/formatters';
import { isOverdue, monthlySeries, orderTotals } from '../serviceMath';
import type { ServiceOrder } from '../types';

interface ServiceStatsTabProps {
  orders: ServiceOrder[];
  today: string;
  itemPlural: string;
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const monthLabel = (key: string) => `${MONTHS[Number(key.slice(5, 7)) - 1]} ${key.slice(2, 4)}`;
const GRID = 'rgb(var(--c-chart-grid))';
const AXIS = 'rgb(var(--c-chart-axis))';

const Kpi: React.FC<{ label: string; value: string; detail?: string; tone?: string }> = ({ label, value, detail, tone }) => (
  <div className="rounded-xl border border-border bg-surface p-4 space-y-1">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-text-muted">{label}</p>
    <p className={`text-lg font-bold tabular-nums ${tone ?? 'text-text-primary'}`}><CountUpText text={value} /></p>
    {detail && <p className="text-[11px] text-text-muted">{detail}</p>}
  </div>
);

/** Estadísticas: totales, estados y lo facturado vs. cobrado de los últimos 6 meses. */
export const ServiceStatsTab: React.FC<ServiceStatsTabProps> = ({ orders, today, itemPlural }) => {
  const totalMotion = useChartMotion(0);
  const paidMotion = useChartMotion(1);
  const totals = orderTotals(orders);
  const overdue = orders.filter((o) => isOverdue(o, today)).length;
  const series = monthlySeries(orders, today).map((r) => ({ ...r, label: monthLabel(r.month) }));
  const rate = totals.total > 0 ? Math.round((totals.paid / totals.total) * 1000) / 10 : null;

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi label="Total facturado" value={formatCurrency(totals.total)} detail={`${formatNumber(totals.count)} ${itemPlural}`} />
        <Kpi label="Cobrado" value={formatCurrency(totals.paid)} tone="text-emerald-400"
          detail={rate === null ? undefined : `${String(rate).replace('.', ',')}% de lo facturado`} />
        <Kpi label="Saldo pendiente" value={formatCurrency(totals.pending)} tone={totals.pending > 0 ? 'text-danger' : undefined}
          detail={overdue > 0 ? `${overdue} vencido${overdue === 1 ? '' : 's'}` : 'Nada vencido'} />
        <Kpi label="Por estado" value={`${totals.byStatus.cobrado} / ${totals.count}`}
          detail={`Pendientes ${totals.byStatus.pendiente} · Parciales ${totals.byStatus.parcial} · Cobrados ${totals.byStatus.cobrado}`} />
      </div>
      <section className="rounded-xl border border-border bg-surface p-4 space-y-2">
        <h2 className="text-sm font-bold text-text-primary">Facturado y cobrado por mes</h2>
        <p className="text-[11px] text-text-muted">Por la fecha de cada {itemPlural === 'servicios' ? 'servicio' : 'orden'}; "cobrado" es lo que ya se cobró de esos registros.</p>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={series} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
              <XAxis dataKey="label" stroke={AXIS} fontSize={11} tickLine={false} axisLine={{ stroke: GRID }} />
              <YAxis stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} tickFormatter={formatCurrencyCompact} width={64} />
              <Tooltip
                cursor={{ fill: 'rgb(var(--c-chart-grid) / 0.3)' }}
                formatter={(value: number, name: string) => [formatCurrency(value), name === 'total' ? 'Facturado' : 'Cobrado']}
                contentStyle={{ background: 'rgb(var(--c-surface))', border: '1px solid rgb(var(--c-border))', borderRadius: 8, fontSize: 12 }}
                labelStyle={{ color: 'rgb(var(--c-text-primary))', fontWeight: 600 }}
              />
              <Legend formatter={(name: string) => (name === 'total' ? 'Facturado' : 'Cobrado')} wrapperStyle={{ fontSize: 11 }} />
              <Bar dataKey="total" fill="rgb(var(--c-primary))" radius={[4, 4, 0, 0]} maxBarSize={36} {...totalMotion} />
              <Bar dataKey="paid" fill="rgb(var(--c-success))" radius={[4, 4, 0, 0]} maxBarSize={36} {...paidMotion} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </section>
    </div>
  );
};
