import React from 'react';
import { useChartMotion } from '@/lib/motion/useChartMotion';
import { CountUpText } from '@/components/motion/CountUpText';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Clock, DollarSign, Droplet, Fuel, Gauge, Hammer } from 'lucide-react';
import { formatCurrency, formatCurrencyCompact, formatNumber } from '@/lib/formatters';
import { fuelCostPerHour, sumStats } from '../jobMath';
import type { MachineStats } from '../types';

interface StatsTabProps {
  stats: MachineStats[];
}

const Kpi: React.FC<{ icon: React.ReactNode; label: string; value: string; hint?: string }> = ({ icon, label, value, hint }) => (
  <div className="rounded-xl border border-border bg-surface p-4 space-y-1">
    <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-text-muted">{icon}{label}</p>
    <p className="text-lg font-bold text-text-primary tabular-nums"><CountUpText text={value} /></p>
    {hint && <p className="text-[11px] text-text-muted">{hint}</p>}
  </div>
);

const GRID = 'rgb(var(--c-chart-grid))';
const AXIS = 'rgb(var(--c-chart-axis))';

/** Estadísticas del período: horas, trabajos, lo generado y el combustible, y un gráfico por máquina. */
export const StatsTab: React.FC<StatsTabProps> = ({ stats }) => {
  const incomeMotion = useChartMotion(0);
  const expenseMotion = useChartMotion(1);
  const total = sumStats(stats);
  const perHour = fuelCostPerHour(total);
  const chart = stats
    .filter((s) => s.income > 0 || s.expenses > 0)
    .map((s) => ({ name: s.name, generado: s.income, gastado: s.expenses }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
        <Kpi icon={<Clock size={12} />} label="Horas trabajadas" value={formatNumber(total.hours)} />
        <Kpi icon={<Hammer size={12} />} label="Trabajos" value={formatNumber(total.jobsCount)} />
        <Kpi icon={<DollarSign size={12} />} label="Total generado" value={formatCurrency(total.income)} />
        <Kpi icon={<Droplet size={12} />} label="Litros de combustible" value={`${formatNumber(total.liters)} l`} />
        <Kpi icon={<Fuel size={12} />} label="Gasto en combustible" value={formatCurrency(total.fuel)}
          hint={`Mantenimiento: ${formatCurrency(total.maintenance)}`} />
        <Kpi icon={<Gauge size={12} />} label="Combustible por hora" value={perHour === null ? '—' : formatCurrency(perHour)}
          hint="Gasto en combustible / horas trabajadas" />
      </div>

      <section className="rounded-xl border border-border bg-surface p-4 space-y-2">
        <h2 className="text-sm font-bold text-text-primary">Generado y gastado por máquina</h2>
        {chart.length === 0 ? (
          <p className="py-10 text-center text-xs text-text-muted">Sin trabajos ni gastos de máquinas en el período.</p>
        ) : (
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chart} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke={GRID} vertical={false} />
                <XAxis dataKey="name" stroke={AXIS} fontSize={11} tickLine={false} axisLine={{ stroke: GRID }} />
                <YAxis stroke={AXIS} fontSize={11} tickLine={false} axisLine={false} tickFormatter={formatCurrencyCompact} width={64} />
                <Tooltip
                  cursor={{ fill: 'rgb(var(--c-chart-grid) / 0.3)' }}
                  formatter={(value: number, name: string) => [formatCurrency(value), name === 'generado' ? 'Generado' : 'Gastado']}
                  contentStyle={{ background: 'rgb(var(--c-surface))', border: '1px solid rgb(var(--c-border))', borderRadius: 8, fontSize: 12 }}
                  labelStyle={{ color: 'rgb(var(--c-text-primary))', fontWeight: 600 }}
                />
                <Legend formatter={(name: string) => (name === 'generado' ? 'Generado' : 'Gastado')} wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="generado" fill="rgb(var(--c-success))" radius={[4, 4, 0, 0]} maxBarSize={36} {...incomeMotion} />
                <Bar dataKey="gastado" fill="rgb(var(--c-danger))" radius={[4, 4, 0, 0]} maxBarSize={36} {...expenseMotion} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
    </div>
  );
};
