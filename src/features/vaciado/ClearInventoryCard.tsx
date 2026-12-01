import React, { useState } from 'react';
import { AlertTriangle, ChevronRight, Loader2 } from 'lucide-react';
import { Company } from '@/types';
import { Button } from '@/components/ui/Button';
import type { ClearMode } from './clearInventoryApi';
import { useClearInventory } from './useClearInventory';

const ACTIONS: { mode: ClearMode; label: string; hint: string; warning: string; confirmLabel: string; needsName: boolean }[] = [
  {
    mode: 'deactivate', label: 'Desactivar todos los productos', needsName: true, confirmLabel: 'Desactivar todos',
    hint: 'Quedan inactivos, sin venderse. Se conserva todo el historial y se puede revertir.',
    warning: 'Todos los productos van a quedar inactivos: no se podrán vender ni cargar en compras. El stock y el historial se conservan. Podés revertirlo con «Reactivar todos».',
  },
  {
    mode: 'delete', label: 'Borrar los productos sin historial', needsName: true, confirmLabel: 'Borrar definitivamente',
    hint: 'Borra para siempre los que nunca se vendieron ni se movieron. Los demás se desactivan.',
    warning: 'Se borran para siempre los productos que no tienen ninguna venta, compra ni movimiento de stock. Los que sí tienen historial no se pueden borrar sin perderlo: quedan desactivados. Esto no se puede deshacer.',
  },
  {
    mode: 'reactivate', label: 'Reactivar todos los productos', needsName: false, confirmLabel: 'Reactivar todos',
    hint: 'Vuelve a activar los productos que estén inactivos.', warning: 'Todos los productos inactivos van a volver a estar activos.',
  },
];

const count = (n: number, one: string, many: string) => `${n.toLocaleString('es-AR')} ${n === 1 ? one : many}`;

/** Datos de Empresa → opciones avanzadas: vaciar el inventario. Escondido y con confirmación. Solo para el administrador. */
export const ClearInventoryCard: React.FC<{ company: Company }> = ({ company }) => {
  const { state, run, reset } = useClearInventory(company.id);
  const [mode, setMode] = useState<ClearMode | null>(null);
  const [typed, setTyped] = useState('');
  const action = ACTIONS.find((a) => a.mode === mode) ?? null;
  const running = state.status === 'running';
  const nameOk = typed.trim().toLowerCase() === company.name.trim().toLowerCase();
  const canRun = !!action && !running && (!action.needsName || nameOk);

  const choose = (next: ClearMode) => { reset(); setTyped(''); setMode(next); };

  return (
    <details className="group rounded-xl border border-border bg-surface">
      <summary className="flex items-center gap-2 p-3 cursor-pointer text-xs font-semibold text-text-muted hover:text-text-secondary list-none">
        <ChevronRight size={14} className="transition-transform group-open:rotate-90" />Opciones avanzadas del inventario
      </summary>
      <div className="p-4 pt-1 space-y-3 border-t border-border">
        <div className="flex items-start gap-2.5 rounded-lg border border-danger/30 bg-danger/5 p-3">
          <AlertTriangle size={16} className="text-danger shrink-0 mt-0.5" />
          <p className="text-xs text-text-secondary leading-relaxed">
            Estas acciones afectan a todos los productos de <strong className="text-text-primary">{company.name}</strong>. Antes de seguir, descargá un respaldo en la tarjeta «Respaldo de datos».
          </p>
        </div>

        <div role="radiogroup" aria-label="Acción" className="space-y-2">
          {ACTIONS.map((a) => (
            <button key={a.mode} type="button" role="radio" aria-checked={mode === a.mode} disabled={running} onClick={() => choose(a.mode)}
              className={`w-full text-left rounded-lg border p-2.5 ${mode === a.mode ? 'border-danger/50 bg-danger/5' : 'border-border bg-surface-2'}`}>
              <span className="block text-xs font-semibold text-text-primary">{a.label}</span>
              <span className="block text-[11px] text-text-muted">{a.hint}</span>
            </button>
          ))}
        </div>

        {action && state.status !== 'done' && (
          <div className="space-y-2.5">
            <p className="text-xs text-text-secondary leading-relaxed">{action.warning}</p>
            {action.needsName && (
              <label className="block space-y-1">
                <span className="text-[11px] text-text-muted">Para confirmar, escribí el nombre de la empresa: <strong className="text-text-secondary">{company.name}</strong></span>
                <input value={typed} onChange={(e) => setTyped(e.target.value)} disabled={running} autoComplete="off" spellCheck={false}
                  className="w-full h-9 rounded-lg border border-border bg-surface-2 px-3 text-sm text-text-primary" />
              </label>
            )}
            <div className="flex justify-end">
              <Button variant={action.mode === 'reactivate' ? 'primary' : 'danger'} disabled={!canRun} onClick={() => void run(action.mode, typed)}>
                {running && <Loader2 size={14} className="animate-spin" />}<span>{action.confirmLabel}</span>
              </Button>
            </div>
          </div>
        )}

        {state.status === 'running' && (
          <div className="space-y-1.5" role="status" aria-live="polite">
            <div className="h-2 rounded-full bg-surface-2 overflow-hidden" role="progressbar" aria-valuemin={0} aria-valuemax={state.total} aria-valuenow={state.done}>
              <div className="h-full bg-primary transition-all" style={{ width: `${state.total > 0 ? Math.round((state.done / state.total) * 100) : 0}%` }} />
            </div>
            <p className="text-[11px] text-text-muted">Procesando… {state.done.toLocaleString('es-AR')} de {state.total.toLocaleString('es-AR')}. No cierres esta ventana.</p>
          </div>
        )}
        {state.status === 'done' && (
          <p role="status" className="text-xs text-emerald-400">
            {[state.totals.deleted > 0 && `${count(state.totals.deleted, 'producto borrado', 'productos borrados')}`,
              state.totals.deactivated > 0 && `${count(state.totals.deactivated, 'producto desactivado', 'productos desactivados')}`,
              state.totals.reactivated > 0 && `${count(state.totals.reactivated, 'producto reactivado', 'productos reactivados')}`]
              .filter(Boolean).join(' y ') || 'No había productos para modificar.'}
          </p>
        )}
        {state.status === 'error' && <p role="alert" className="text-xs text-danger">{state.message}</p>}
      </div>
    </details>
  );
};
