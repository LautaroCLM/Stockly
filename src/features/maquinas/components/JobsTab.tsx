import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Ban } from 'lucide-react';
import { formatCurrency, formatDateShort, formatNumber } from '@/lib/formatters';
import { fromHundredths, toHundredths } from '@/lib/decimal';
import { createMachineJob, fetchMachineJobs, voidMachineJob } from '../api/machineWorkApi';
import { useLiveList } from '@/hooks/useLiveList';
import type { Machine, MachineJob, MachineJobInput } from '../types';
import { JobForm } from './JobForm';
import { VoidJobModal } from './VoidJobModal';
import { ListState, TD, TH } from '@/components/shared/FormParts';

interface JobsTabProps {
  companyId: string;
  from: string;
  to: string;
  machines: Machine[];
  canOperate: boolean;
}

const TABLES = ['machine_jobs', 'machines'] as const;

/** Pestaña Trabajos: formulario de carga y los trabajos del período. */
export const JobsTab: React.FC<JobsTabProps> = ({ companyId, from, to, machines, canOperate }) => {
  const jobs = useLiveList(`${companyId}|${from}|${to}`, true, () => fetchMachineJobs(companyId, from, to), TABLES,
    'No se pudieron cargar los trabajos.');
  const [voiding, setVoiding] = useState<MachineJob | null>(null);
  const rows = jobs.rows ?? [];
  const totalHours = fromHundredths(rows.reduce((acc, j) => acc + toHundredths(j.hours), 0));
  const totalIncome = fromHundredths(rows.reduce((acc, j) => acc + toHundredths(j.total), 0));

  const submit = async (input: MachineJobInput) => {
    const result = await createMachineJob(companyId, input);
    if (result.ok || result.uncertain) await jobs.reload();
    return result;
  };

  return (
    <div className="space-y-4">
      {canOperate && <JobForm machines={machines.filter((m) => m.status !== 'inactive')} onSubmit={submit} />}
      <ListState isLoading={jobs.isLoading} error={jobs.error} isEmpty={rows.length === 0} onRetry={() => void jobs.reload()}
        loadingText="Cargando trabajos..." emptyText="Sin trabajos registrados en el período.">
        <div className="overflow-x-auto border border-border rounded-xl bg-surface">
          <table className="w-full text-xs min-w-[900px]">
            <thead>
              <tr className="text-left text-text-muted border-b border-border bg-surface-2/60 uppercase tracking-wide text-[11px]">
                <th className={TH}>Fecha</th><th className={TH}>Máquina</th><th className={TH}>Cliente</th><th className={TH}>Operador</th>
                <th className={TH}>Inicio</th><th className={TH}>Fin</th><th className={`${TH} text-right`}>Horas</th>
                <th className={`${TH} text-right`}>$/H</th><th className={`${TH} text-right`}>Total</th>
                {canOperate && <th className={TH} aria-label="Acciones" />}
              </tr>
            </thead>
            <tbody>
              {rows.map((j) => (
                <tr key={j.id} className="border-b border-border/60 last:border-b-0" title={j.notes ?? undefined}>
                  <td className={`${TD} text-text-secondary`}>{formatDateShort(j.date)}</td>
                  <td className={`${TD} font-semibold text-text-primary`}>{j.machineName}</td>
                  <td className={`${TD} text-text-secondary`}>{j.customerName ?? '—'}</td>
                  <td className={`${TD} text-text-secondary`}>{j.operatorName ?? '—'}</td>
                  <td className={`${TD} text-text-secondary tabular-nums`}>{j.startTime ?? '—'}</td>
                  <td className={`${TD} text-text-secondary tabular-nums`}>{j.endTime ?? '—'}</td>
                  <td className={`${TD} text-right tabular-nums`}>{formatNumber(j.hours)}</td>
                  <td className={`${TD} text-right tabular-nums text-text-secondary`}>{formatCurrency(j.pricePerHour)}</td>
                  <td className={`${TD} text-right tabular-nums font-semibold text-text-primary`}>{formatCurrency(j.total)}</td>
                  {canOperate && (
                    <td className={`${TD} text-right`}>
                      <button type="button" onClick={() => setVoiding(j)} aria-label={`Anular trabajo de ${j.machineName}`}
                        className="p-1.5 rounded-md text-text-muted hover:text-danger hover:bg-danger/10"><Ban size={14} /></button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-border font-semibold text-text-primary">
                <td className={TD} colSpan={6}>{rows.length} {rows.length === 1 ? 'trabajo' : 'trabajos'}</td>
                <td className={`${TD} text-right tabular-nums`}>{formatNumber(totalHours)}</td>
                <td className={TD} />
                <td className={`${TD} text-right tabular-nums`}>{formatCurrency(totalIncome)}</td>
                {canOperate && <td className={TD} />}
              </tr>
            </tfoot>
          </table>
        </div>
      </ListState>
      <AnimatePresence>
        {voiding && (
          <VoidJobModal job={voiding} onClose={() => setVoiding(null)}
            onSubmit={async (reason) => {
              const result = await voidMachineJob(companyId, voiding.id, reason);
              if (result.ok || result.uncertain) await jobs.reload();
              return result;
            }} />
        )}
      </AnimatePresence>
    </div>
  );
};
