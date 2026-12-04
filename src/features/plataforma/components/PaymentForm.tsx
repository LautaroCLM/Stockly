import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { fromHundredths, parseHundredths } from '@/lib/decimal';
import { suggestedPeriod } from '../access';
import type { PaymentInput } from '../types';

interface PaymentFormProps {
  companyId: string;
  lastPaidPeriod: string | null;
  today: string;
  isBusy: boolean;
  onSubmit: (input: PaymentInput) => Promise<string | null>;
}

const FIELD = 'w-full px-3 py-2 text-xs rounded-lg bg-surface-2 border border-border text-text-primary';

/** Alta de un pago: mes pagado, fecha de pago, monto (opcional) y nota. */
export const PaymentForm: React.FC<PaymentFormProps> = ({ companyId, lastPaidPeriod, today, isBusy, onSubmit }) => {
  const [period, setPeriod] = useState(() => suggestedPeriod(lastPaidPeriod, today));
  const [paidOn, setPaidOn] = useState(today);
  const [amount, setAmount] = useState('');
  const [notes, setNotes] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setPeriod(suggestedPeriod(lastPaidPeriod, today));
  }, [lastPaidPeriod, today]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setLocalError(null);
    const cents = amount.trim() ? parseHundredths(amount) : null;
    if (amount.trim() && cents === null) {
      setLocalError('El monto debe ser un número con hasta 2 decimales (ej.: 4500,00).');
      return;
    }
    if (!period || !paidOn) {
      setLocalError('Indicá el mes pagado y la fecha de pago.');
      return;
    }
    if (paidOn > today) {
      setLocalError('La fecha de pago no puede ser futura.');
      return;
    }
    const failure = await onSubmit({
      companyId, period, paidOn, amount: cents === null ? null : fromHundredths(cents), notes: notes.trim(),
    });
    if (!failure) {
      setAmount('');
      setNotes('');
    }
  };

  return (
    <form onSubmit={(event) => void submit(event)} className="space-y-3 p-3 rounded-xl border border-border bg-surface-2/30">
      <p className="text-xs font-semibold text-text-secondary">Registrar pago</p>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span className="text-[11px] text-text-muted">Mes pagado</span>
          <input type="month" required value={period} onChange={(e) => setPeriod(e.target.value)} className={FIELD} />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-text-muted">Fecha de pago</span>
          <input type="date" required max={today} value={paidOn} onChange={(e) => setPaidOn(e.target.value)} className={FIELD} />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-text-muted">Monto (opcional)</span>
          <input inputMode="decimal" placeholder="4500,00" value={amount} onChange={(e) => setAmount(e.target.value)} className={FIELD} />
        </label>
        <label className="space-y-1">
          <span className="text-[11px] text-text-muted">Nota (opcional)</span>
          <input maxLength={300} placeholder="Transferencia" value={notes} onChange={(e) => setNotes(e.target.value)} className={FIELD} />
        </label>
      </div>
      {localError && <p role="alert" className="text-xs text-danger">{localError}</p>}
      <Button type="submit" size="sm" disabled={isBusy} className="w-full">
        <Plus className="w-4 h-4" /> Marcar como pagado
      </Button>
    </form>
  );
};
