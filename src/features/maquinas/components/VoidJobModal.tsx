import React, { useState } from 'react';
import { Ban, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatDateShort } from '@/lib/formatters';
import { CASH_FIELD_CLASS, CashFormError, CashModalShell } from '@/features/caja/components/CashModalShell';
import type { MachineActionResult, MachineJob } from '../types';

interface VoidJobModalProps {
  job: MachineJob;
  onClose: () => void;
  onSubmit: (reason: string) => Promise<MachineActionResult>;
}

/** Anula un trabajo con motivo obligatorio. Los trabajos no se editan ni se borran. */
export const VoidJobModal: React.FC<VoidJobModalProps> = ({ job, onClose, onSubmit }) => {
  const [reason, setReason] = useState('');
  const [error, setError] = useState<{ message: string; uncertain?: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) return setError({ message: 'Indicá el motivo de la anulación.' });
    setIsSubmitting(true);
    setError(null);
    const result = await onSubmit(reason.trim());
    setIsSubmitting(false);
    if (result.ok) onClose();
    else setError({ message: result.message, uncertain: result.uncertain });
  };

  return (
    <CashModalShell title="Anular trabajo" subtitle={`${job.machineName} · ${formatDateShort(job.date)} · ${formatCurrency(job.total)}`}
      icon={<Ban size={18} />} isBusy={isSubmitting} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6 space-y-3 text-xs">
        <p className="text-text-muted leading-relaxed">
          El trabajo deja de sumar en las estadísticas y la rentabilidad, pero queda en la auditoría. Si hubo un error de carga, anulalo y cargalo de nuevo.
        </p>
        <div className="space-y-1">
          <label htmlFor="void-job-reason" className="font-semibold text-text-secondary">Motivo <span className="text-danger">*</span></label>
          <input id="void-job-reason" maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)}
            disabled={isSubmitting} className={CASH_FIELD_CLASS} />
        </div>
        <CashFormError message={error?.message ?? null} uncertain={error?.uncertain} />
        <div className="modal-sticky-footer flex justify-end gap-2.5">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="gap-1.5">
            {isSubmitting && <Loader2 size={14} className="animate-spin" />}
            <span>Anular trabajo</span>
          </Button>
        </div>
      </form>
    </CashModalShell>
  );
};
