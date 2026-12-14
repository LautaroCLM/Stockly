import React from 'react';
import { formatCurrency, formatDateShort, formatNumber } from '@/lib/formatters';
import { fromHundredths, toHundredths } from '@/lib/decimal';
import { EXPENSE_METHOD_LABELS, EXPENSE_PAYMENT_METHODS } from '@/features/gastos/types';
import type { ExpensePaymentMethod } from '@/features/gastos/types';
import { fetchMachineExpenses, registerMachineExpense } from '../api/machineWorkApi';
import { useLiveList } from '@/hooks/useLiveList';
import { MAINTENANCE_KIND_LABELS } from '../types';
import type { Machine, MachineExpenseInput, MachineExpenseKind } from '../types';
import { MachineExpenseForm } from './MachineExpenseForm';
import { ListState, TD, TH } from '@/components/shared/FormParts';

interface MachineExpenseTabProps {
  kind: MachineExpenseKind;
  companyId: string;
  from: string;
  to: string;
  machines: Machine[];
  canOperate: boolean;
}

const TABLES = ['expenses', 'machines'] as const;
const methodLabel = (m: string) =>
  (EXPENSE_PAYMENT_METHODS as readonly string[]).includes(m) ? EXPENSE_METHOD_LABELS[m as ExpensePaymentMethod] : m;

/** Pestañas Combustible y Mantenimiento: formulario de carga y lo cargado en el período. */
export const MachineExpenseTab: React.FC<MachineExpenseTabProps> = ({ kind, companyId, from, to, machines, canOperate }) => {
  const isFuel = kind === 'combustible';
  const list = useLiveList(`${kind}|${companyId}|${from}|${to}`, true, () => fetchMachineExpenses(companyId, kind, from, to), TABLES,
    'No se pudieron cargar las cargas.');
  const rows = list.rows ?? [];
  const total = fromHundredths(rows.reduce((acc, r) => acc + toHundredths(r.amount), 0));
  const liters = fromHundredths(rows.reduce((acc, r) => acc + toHundredths(r.liters ?? 0), 0));

  const submit = async (input: MachineExpenseInput) => {
    const result = await registerMachineExpense(companyId, input);
    if (result.ok || result.uncertain) await list.reload();
    return result;
  };

  return (
    <div className="space-y-4">
      {canOperate && <MachineExpenseForm kind={kind} machines={machines.filter((m) => m.status !== 'inactive')} onSubmit={submit} />}
      <ListState isLoading={list.isLoading} error={list.error} isEmpty={rows.length === 0} onRetry={() => void list.reload()}
        loadingText="Cargando..." emptyText={isFuel ? 'Sin cargas de combustible en el período.' : 'Sin mantenimientos en el período.'}>
        <div className="overflow-x-auto border border-border rounded-xl bg-surface">
          <table className="w-full text-xs min-w-[760px]">
            <thead>
              <tr className="text-left text-text-muted border-b border-border bg-surface-2/60 uppercase tracking-wide text-[11px]">
                <th className={TH}>Fecha</th><th className={TH}>Máquina</th>
                <th className={TH}>{isFuel ? 'Litros' : 'Tipo'}</th><th className={TH}>Detalle</th>
                <th className={`${TH} text-right`}>Horómetro</th><th className={TH}>Pago</th><th className={`${TH} text-right`}>Importe</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.expenseId} className="border-b border-border/60 last:border-b-0">
                  <td className={`${TD} text-text-secondary`}>{formatDateShort(r.date)}</td>
                  <td className={`${TD} font-semibold text-text-primary`}>{r.machineName}</td>
                  <td className={`${TD} tabular-nums`}>
                    {isFuel ? (r.liters === null ? '—' : `${formatNumber(r.liters)} l`) : r.maintenanceKind ? MAINTENANCE_KIND_LABELS[r.maintenanceKind] : 'Repuestos'}
                  </td>
                  <td className="p-3 text-text-secondary max-w-[280px] truncate" title={r.description}>{r.description}</td>
                  <td className={`${TD} text-right tabular-nums text-text-secondary`}>{r.hourMeter === null ? '—' : formatNumber(r.hourMeter)}</td>
                  <td className={`${TD} text-text-secondary`}>{methodLabel(r.paymentMethod)}</td>
                  <td className={`${TD} text-right tabular-nums font-semibold text-text-primary`}>{formatCurrency(r.amount)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border font-semibold text-text-primary">
                <td className={TD} colSpan={2}>{rows.length} {rows.length === 1 ? 'registro' : 'registros'}</td>
                <td className={`${TD} tabular-nums`}>{isFuel ? `${formatNumber(liters)} l` : ''}</td>
                <td className={TD} colSpan={3} />
                <td className={`${TD} text-right tabular-nums`}>{formatCurrency(total)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      </ListState>
      <p className="text-[11px] text-text-muted">Para anular una carga, hacelo desde Gastos: se descuenta acá automáticamente.</p>
    </div>
  );
};
