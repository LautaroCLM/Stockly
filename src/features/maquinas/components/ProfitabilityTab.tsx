import React from 'react';
import { formatCurrency, formatNumber, formatPercentValue } from '@/lib/formatters';
import { machineMargin, machineResult, sumStats } from '../jobMath';
import type { MachineStats } from '../types';
import { TD, TH } from '@/components/shared/FormParts';

interface ProfitabilityTabProps {
  stats: MachineStats[];
}

const resultClass = (value: number) => (value > 0 ? 'text-emerald-400' : value < 0 ? 'text-danger' : 'text-text-muted');

/** Rentabilidad: por máquina, lo generado con trabajos menos lo gastado (combustible, mantenimiento y otros). */
export const ProfitabilityTab: React.FC<ProfitabilityTabProps> = ({ stats }) => {
  const rows = stats.filter((s) => s.status !== 'inactive' || s.income > 0 || s.expenses > 0);
  const total = sumStats(rows);
  const totalResult = machineResult(total);
  const totalMargin = machineMargin(total);

  if (rows.length === 0) {
    return <p className="py-10 text-center text-xs text-text-muted">No hay máquinas para analizar. Agregá una en la pestaña Máquinas.</p>;
  }

  return (
    <div className="space-y-2">
      <div className="overflow-x-auto border border-border rounded-xl bg-surface">
        <table className="w-full text-xs min-w-[860px]">
          <thead>
            <tr className="text-left text-text-muted border-b border-border bg-surface-2/60 uppercase tracking-wide text-[11px]">
              <th className={TH}>Máquina</th><th className={`${TH} text-right`}>Horas</th><th className={`${TH} text-right`}>Generado</th>
              <th className={`${TH} text-right`}>Combustible</th><th className={`${TH} text-right`}>Mantenimiento</th>
              <th className={`${TH} text-right`}>Otros gastos</th><th className={`${TH} text-right`}>Resultado</th><th className={`${TH} text-right`}>Margen</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((s) => {
              const result = machineResult(s);
              const margin = machineMargin(s);
              return (
                <tr key={s.machineId} className="border-b border-border/60 last:border-b-0">
                  <td className={`${TD} font-semibold text-text-primary`}>{s.name}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatNumber(s.hours)}</td>
                  <td className={`${TD} text-right tabular-nums text-text-primary`}>{formatCurrency(s.income)}</td>
                  <td className={`${TD} text-right tabular-nums text-text-secondary`}>{formatCurrency(s.fuel)}</td>
                  <td className={`${TD} text-right tabular-nums text-text-secondary`}>{formatCurrency(s.maintenance)}</td>
                  <td className={`${TD} text-right tabular-nums text-text-secondary`}>{formatCurrency(s.other)}</td>
                  <td className={`${TD} text-right tabular-nums font-bold ${resultClass(result)}`}>{formatCurrency(result)}</td>
                  <td className={`${TD} text-right tabular-nums ${resultClass(result)}`}>{margin === null ? '—' : formatPercentValue(margin)}</td>
                </tr>
              );
            })}
          </tbody>
          <tfoot>
            <tr className="border-t border-border font-bold text-text-primary">
              <td className={TD}>Total</td>
              <td className={`${TD} text-right tabular-nums`}>{formatNumber(total.hours)}</td>
              <td className={`${TD} text-right tabular-nums`}>{formatCurrency(total.income)}</td>
              <td className={`${TD} text-right tabular-nums`}>{formatCurrency(total.fuel)}</td>
              <td className={`${TD} text-right tabular-nums`}>{formatCurrency(total.maintenance)}</td>
              <td className={`${TD} text-right tabular-nums`}>{formatCurrency(total.other)}</td>
              <td className={`${TD} text-right tabular-nums ${resultClass(totalResult)}`}>{formatCurrency(totalResult)}</td>
              <td className={`${TD} text-right tabular-nums ${resultClass(totalResult)}`}>{totalMargin === null ? '—' : formatPercentValue(totalMargin)}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-[11px] text-text-muted">Generado = trabajos cargados en el período (horas x precio por hora). Gastos = los cargados a cada máquina, también desde Gastos.</p>
    </div>
  );
};
