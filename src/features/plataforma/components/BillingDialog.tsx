import React, { useState } from 'react';
import { PlatformDialog } from './PlatformDialog';
import type { BillingMode, PlatformCompany } from '../types';

interface BillingDialogProps {
  company: PlatformCompany;
  onClose: () => void;
  onConfirm: (mode: BillingMode, graceDays: number) => Promise<string | null>;
}

/** Cambia la modalidad de mensualidad (exenta o mensual) y los días de gracia. */
export const BillingDialog: React.FC<BillingDialogProps> = ({ company, onClose, onConfirm }) => {
  const [mode, setMode] = useState<BillingMode>(company.billingMode);
  const [grace, setGrace] = useState(String(company.graceDays));
  const [isBusy, setIsBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    const graceDays = Number(grace);
    if (!Number.isInteger(graceDays) || graceDays < 0 || graceDays > 60) {
      setError('Los días de gracia deben ser un número entero entre 0 y 60.');
      return;
    }
    setIsBusy(true);
    setError(null);
    const failure = await onConfirm(mode, graceDays);
    setIsBusy(false);
    if (failure) setError(failure);
    else onClose();
  };

  const option = (value: BillingMode, label: string, help: string) => (
    <label className={`flex gap-3 p-3 rounded-lg border cursor-pointer ${mode === value ? 'border-primary bg-primary/10' : 'border-border bg-surface-2/40'}`}>
      <input type="radio" name="billing-mode" checked={mode === value} onChange={() => setMode(value)} className="mt-0.5" />
      <span className="space-y-0.5">
        <span className="block text-xs font-semibold text-text-primary">{label}</span>
        <span className="block text-[11px] text-text-muted">{help}</span>
      </span>
    </label>
  );

  return (
    <PlatformDialog
      title="Mensualidad"
      subtitle={company.name}
      onClose={onClose}
      isBusy={isBusy}
      error={error}
      confirmLabel="Guardar"
      onConfirm={() => void submit()}
    >
      <div className="space-y-2">
        {option('exempt', 'Exenta', 'No paga mensualidad y tiene acceso siempre.')}
        {option('monthly', 'Mensual', 'Tiene acceso hasta el fin del último mes pagado más los días de gracia.')}
      </div>
      {mode === 'monthly' && (
        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-text-secondary">Días de gracia después de cada mes</span>
          <input
            type="number"
            min={0}
            max={60}
            value={grace}
            onChange={(event) => setGrace(event.target.value)}
            className="w-28 px-3 py-2 text-xs rounded-lg bg-surface-2 border border-border text-text-primary"
          />
        </label>
      )}
      {company.billingMode === 'exempt' && mode === 'monthly' && (
        <p className="text-[11px] text-warning">
          Si no registrás un pago, la empresa se bloquea cuando pasen los días de gracia desde hoy.
        </p>
      )}
    </PlatformDialog>
  );
};
