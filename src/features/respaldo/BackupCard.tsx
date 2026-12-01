import React, { useState } from 'react';
import { DatabaseBackup, Download, Loader2 } from 'lucide-react';
import { Company } from '@/types';
import { Button } from '@/components/ui/Button';
import { BACKUP_OPTIONS, defaultBackupSelection, selectionUsesPeriod, type BackupOptionId, type BackupPeriod } from './backupOptions';
import { useBackup } from './useBackup';

const PERIODS: { id: BackupPeriod; label: string }[] = [
  { id: 'all', label: 'Todo el historial' },
  { id: 'last_year', label: 'Último año' },
];

/** Datos de Empresa → respaldo: baja un Excel con los datos de la empresa. Solo para el administrador. */
export const BackupCard: React.FC<{ company: Company }> = ({ company }) => {
  const { state, run, reset } = useBackup(company.id, company.name);
  const [selected, setSelected] = useState<BackupOptionId[]>(defaultBackupSelection);
  const [period, setPeriod] = useState<BackupPeriod>('all');
  const running = state.status === 'running';

  const toggle = (id: BackupOptionId) => {
    reset();
    setSelected((list) => (list.includes(id) ? list.filter((x) => x !== id) : [...list, id]));
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 space-y-3" aria-labelledby="backup-title">
      <div className="flex items-start gap-3">
        <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border bg-primary/10 border-primary/25 text-primary"><DatabaseBackup size={16} /></span>
        <div>
          <h2 id="backup-title" className="text-sm font-bold text-text-primary">Respaldo de datos</h2>
          <p className="text-xs text-text-muted">
            Descargá un archivo de Excel con los datos de la empresa, para guardarlo o consultarlo. Incluye costos y datos de clientes:
            guardalo en un lugar seguro. Es una copia para tener a mano: no se puede restaurar desde acá (los productos sí se pueden volver a importar).
          </p>
        </div>
      </div>

      <fieldset disabled={running} className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <legend className="sr-only">Qué incluir en el respaldo</legend>
        {BACKUP_OPTIONS.map((o) => (
          <label key={o.id} className={`flex items-start gap-2.5 rounded-lg border p-2.5 cursor-pointer ${selected.includes(o.id) ? 'border-primary/50 bg-primary/5' : 'border-border bg-surface-2'}`}>
            <input type="checkbox" checked={selected.includes(o.id)} onChange={() => toggle(o.id)} className="mt-0.5 accent-[rgb(var(--c-primary))]" />
            <span>
              <span className="block text-xs font-semibold text-text-primary">{o.label}{o.sensitive && <span className="ml-1.5 text-[10px] font-normal text-warning">datos personales</span>}</span>
              <span className="block text-[11px] text-text-muted">{o.hint}</span>
            </span>
          </label>
        ))}
      </fieldset>

      {selectionUsesPeriod(selected) && (
        <div role="radiogroup" aria-label="Período" className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-text-secondary">Período de ventas, compras, gastos, cobros, cajas y movimientos:</span>
          {PERIODS.map((p) => (
            <button key={p.id} type="button" role="radio" aria-checked={period === p.id} disabled={running} onClick={() => { reset(); setPeriod(p.id); }}
              className={`px-3 h-8 rounded-lg text-xs font-semibold border ${period === p.id ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-text-secondary border-border'}`}>{p.label}</button>
          ))}
        </div>
      )}

      {state.status === 'running' && (
        <div className="space-y-1.5" role="status" aria-live="polite">
          <div className="h-2 rounded-full bg-surface-2 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={state.total} aria-valuenow={state.done}>
            <div className="h-full bg-primary transition-all" style={{ width: `${Math.round((state.done / state.total) * 100)}%` }} />
          </div>
          <p className="text-[11px] text-text-muted">{state.label} ({state.done} de {state.total})</p>
        </div>
      )}
      {state.status === 'done' && <p role="status" className="text-xs text-emerald-400">{state.message}</p>}
      {state.status === 'error' && <p role="alert" className="text-xs text-danger">{state.message}</p>}

      <div className="flex items-center justify-between gap-3">
        <p className="text-[11px] text-text-muted">Cada descarga queda registrada en la Auditoría.</p>
        <Button disabled={running || selected.length === 0} onClick={() => void run(selected, period)}>
          {running ? <Loader2 size={14} className="animate-spin" /> : <Download size={14} />}<span>Descargar respaldo</span>
        </Button>
      </div>
    </section>
  );
};
