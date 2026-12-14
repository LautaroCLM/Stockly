import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { Ban, HandCoins, Loader2, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/shared/FormParts';
import { formatCurrency, formatDateShort } from '@/lib/formatters';
import { localDateInputValue } from '@/lib/localDate';
import { useLiveList } from '@/hooks/useLiveList';
import { paymentMethodLabel } from '@/features/inventario/paymentMethods';
import { CASH_FIELD_CLASS, CashFormError, CashModalShell } from '@/features/caja/components/CashModalShell';
import { fetchServicePayments, registerServicePayment, voidServicePayment } from '../api/serviceOrdersApi';
import { KIND_CONFIG } from '../kindConfig';
import { orderBalance, validatePayment } from '../serviceMath';
import { SERVICE_PAYMENT_METHODS } from '../types';
import type { ServiceOrder, ServicePayment, ServicePaymentInput, ServicePaymentMethod } from '../types';
import { ReasonModal } from './ReasonModal';

interface OrderPaymentsModalProps {
  companyId: string;
  order: ServiceOrder;
  canOperate: boolean;
  onClose: () => void;
}

const TABLES = ['service_order_payments'] as const;
const amountText = (n: number) => String(n).replace('.', ',');

/** Cobros de una orden: resumen, registrar un cobro (parcial o total) y anular cobros. */
export const OrderPaymentsModal: React.FC<OrderPaymentsModalProps> = ({ companyId, order, canOperate, onClose }) => {
  const config = KIND_CONFIG[order.kind];
  const balance = orderBalance(order);
  const payments = useLiveList(`${companyId}|${order.id}`, true, () => fetchServicePayments(companyId, order.id), TABLES,
    'No se pudieron cargar los cobros.');
  const [values, setValues] = useState<ServicePaymentInput>({ date: localDateInputValue(), amount: amountText(balance), method: 'efectivo', notes: '' });
  const [error, setError] = useState<{ message: string; uncertain?: boolean } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [voiding, setVoiding] = useState<ServicePayment | null>(null);
  const set = (key: keyof ServicePaymentInput, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validatePayment(values, balance, localDateInputValue());
    if (problem) return setError({ message: problem });
    setIsSubmitting(true);
    setError(null);
    setNotice(null);
    const result = await registerServicePayment(companyId, order.id, values);
    setIsSubmitting(false);
    if (!result.ok) return setError({ message: result.message, uncertain: result.uncertain });
    const wasCash = values.method === 'efectivo';
    setNotice(wasCash && !result.cashRegistered
      ? 'Cobro guardado. No había una caja abierta, así que el efectivo no se sumó a la caja.'
      : wasCash ? 'Cobro guardado y sumado a la caja abierta.' : 'Cobro guardado.');
    setValues((v) => ({ ...v, amount: '', notes: '' }));
    await payments.reload();
  };

  const rows = payments.rows ?? [];
  const headerName = order.kind === 'atmosferico' ? order.clientName : order.expedientNumber ? `Exp. ${order.expedientNumber}` : order.clientName;

  return (
    <CashModalShell title={`Cobros del ${config.item} #${order.number}`} subtitle={headerName ?? undefined} icon={<HandCoins size={18} />}
      isBusy={isSubmitting} onClose={onClose}>
      <div className="p-6 space-y-4 text-xs">
        <div className="grid grid-cols-3 gap-2 text-center">
          {[['Total', order.total, 'text-text-primary'], ['Cobrado', order.paidTotal, 'text-emerald-400'], ['Saldo', balance, balance > 0 ? 'text-danger' : 'text-emerald-400']].map(
            ([label, value, tone]) => (
              <div key={label as string} className="rounded-lg border border-border bg-surface-2/60 p-2">
                <p className="text-[10px] uppercase tracking-wide text-text-muted">{label}</p>
                <p className={`font-bold tabular-nums ${tone}`}>{formatCurrency(value as number)}</p>
              </div>
            ))}
        </div>

        {canOperate && balance > 0 && (
          <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-border p-3">
            <div className="grid grid-cols-3 gap-2">
              <FormField id="pay-date" label="Fecha" required>
                <input id="pay-date" type="date" value={values.date} max={localDateInputValue()} onChange={(e) => set('date', e.target.value)}
                  disabled={isSubmitting} className={CASH_FIELD_CLASS} />
              </FormField>
              <FormField id="pay-amount" label="Importe ($)" required>
                <input id="pay-amount" inputMode="decimal" value={values.amount} onChange={(e) => set('amount', e.target.value)}
                  disabled={isSubmitting} className={CASH_FIELD_CLASS} />
              </FormField>
              <FormField id="pay-method" label="Forma de pago" required>
                <select id="pay-method" value={values.method} onChange={(e) => set('method', e.target.value as ServicePaymentMethod)}
                  disabled={isSubmitting} className={CASH_FIELD_CLASS}>
                  {SERVICE_PAYMENT_METHODS.map((m) => <option key={m} value={m}>{paymentMethodLabel(m)}</option>)}
                </select>
              </FormField>
            </div>
            <FormField id="pay-notes" label="Nota">
              <input id="pay-notes" maxLength={300} value={values.notes} onChange={(e) => set('notes', e.target.value)}
                placeholder="N.º de transferencia, cheque..." disabled={isSubmitting} className={CASH_FIELD_CLASS} />
            </FormField>
            <CashFormError message={error?.message ?? null} uncertain={error?.uncertain} />
            <div className="flex items-center gap-3">
              <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="gap-1.5">
                {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <HandCoins size={14} />}<span>Registrar cobro</span>
              </Button>
              <span className="text-text-muted">El efectivo entra a la caja abierta.</span>
            </div>
          </form>
        )}
        {notice && <p role="status" className="text-emerald-400">{notice}</p>}

        <section className="space-y-1.5">
          <h3 className="font-bold text-text-primary">Cobros registrados</h3>
          {payments.error && <p role="alert" className="text-danger">{payments.error}</p>}
          {payments.rows === null ? (
            !payments.error && <p className="text-text-muted"><Loader2 size={12} className="inline animate-spin mr-1.5" />Cargando cobros...</p>
          ) : rows.length === 0 ? (
            <p className="text-text-muted">Todavía no tiene cobros.</p>
          ) : (
            <ul className="divide-y divide-border/60 border border-border rounded-lg">
              {rows.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-3 py-2">
                  <span className="text-text-secondary w-20">{formatDateShort(p.date)}</span>
                  <span className="flex-1 text-text-secondary">
                    {paymentMethodLabel(p.method)}{p.inCash && <Wallet size={12} className="inline ml-1.5 text-primary" aria-label="Entró a la caja" />}
                    {p.notes && <span className="block text-[11px] text-text-muted">{p.notes}</span>}
                  </span>
                  <span className="font-semibold tabular-nums text-text-primary">{formatCurrency(p.amount)}</span>
                  {canOperate && (
                    <button type="button" onClick={() => setVoiding(p)} aria-label="Anular cobro"
                      className="p-1.5 rounded-md text-text-muted hover:text-danger hover:bg-danger/10"><Ban size={13} /></button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>
        <div className="flex justify-end"><Button variant="secondary" size="sm" onClick={onClose}>Cerrar</Button></div>
      </div>
      <AnimatePresence>
        {voiding && (
          <ReasonModal title="Anular cobro" subtitle={`${formatDateShort(voiding.date)} · ${formatCurrency(voiding.amount)}`}
            explanation={voiding.inCash ? 'El cobro entró a la caja: el efectivo sale de la caja abierta (tiene que haber una). El saldo vuelve a quedar pendiente.' : 'El saldo vuelve a quedar pendiente. El cobro queda en la auditoría.'}
            confirmLabel="Anular cobro" onClose={() => setVoiding(null)}
            onSubmit={async (reason) => {
              const result = await voidServicePayment(companyId, voiding.id, reason);
              if (result.ok || result.uncertain) await payments.reload();
              return result;
            }} />
        )}
      </AnimatePresence>
    </CashModalShell>
  );
};
