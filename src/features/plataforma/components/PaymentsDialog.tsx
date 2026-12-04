import React, { useCallback, useEffect, useState } from 'react';
import { Loader2, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatCurrency, formatDateShort } from '@/lib/formatters';
import { toUserMessage } from '@/lib/errorMessages';
import { fetchPlatformPayments } from '../api/platformApi';
import { PlatformDialog } from './PlatformDialog';
import { PaymentForm } from './PaymentForm';
import type { PaymentInput, PlatformCompany, PlatformPayment } from '../types';

interface PaymentsDialogProps {
  company: PlatformCompany;
  today: string;
  onClose: () => void;
  onRecord: (input: PaymentInput) => Promise<string | null>;
  onDelete: (paymentId: string) => Promise<string | null>;
}

const monthLabel = (period: string) =>
  new Intl.DateTimeFormat('es-AR', { month: 'long', year: 'numeric' }).format(
    new Date(Number(period.slice(0, 4)), Number(period.slice(5, 7)) - 1, 1)
  );

/** Pagos de mensualidad de una empresa: registrar uno nuevo y ver o borrar los anteriores. */
export const PaymentsDialog: React.FC<PaymentsDialogProps> = ({ company, today, onClose, onRecord, onDelete }) => {
  const [payments, setPayments] = useState<PlatformPayment[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setPayments(await fetchPlatformPayments(company.id));
    } catch (err) {
      setError(toUserMessage(err, 'No se pudieron cargar los pagos.'));
      setPayments([]);
    }
  }, [company.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const act = async (action: () => Promise<string | null>) => {
    setIsBusy(true);
    setError(null);
    const failure = await action();
    setIsBusy(false);
    if (failure) setError(failure);
    else await load();
    return failure;
  };

  return (
    <PlatformDialog title="Pagos de mensualidad" subtitle={company.name} onClose={onClose} isBusy={isBusy} error={error}>
      {company.billingMode === 'exempt' && (
        <p className="text-[11px] text-text-muted">La empresa es exenta: los pagos se guardan, pero no cambian su acceso.</p>
      )}
      <PaymentForm
        companyId={company.id}
        lastPaidPeriod={payments?.[0]?.period ?? company.lastPaidPeriod}
        today={today}
        isBusy={isBusy}
        onSubmit={(input) => act(() => onRecord(input))}
      />
      <div className="space-y-1.5">
        <p className="text-xs font-semibold text-text-secondary">Pagos registrados</p>
        {payments === null ? (
          <p className="flex items-center gap-2 text-xs text-text-muted"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Cargando…</p>
        ) : payments.length === 0 ? (
          <p className="text-xs text-text-muted">Todavía no hay pagos registrados.</p>
        ) : (
          <ul className="space-y-1">
            {payments.map((payment) => (
              <li key={payment.id} className="flex items-center gap-2 text-xs bg-surface-2/60 border border-border rounded-lg px-3 py-2">
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-text-primary capitalize">{monthLabel(payment.period)}</p>
                  <p className="text-text-muted truncate">
                    Pagó el {formatDateShort(payment.paidOn)}
                    {payment.amount !== null && ` · ${formatCurrency(payment.amount)}`}
                    {payment.notes && ` · ${payment.notes}`}
                  </p>
                </div>
                {confirmDelete === payment.id ? (
                  <Button variant="danger" size="sm" disabled={isBusy}
                    onClick={() => void act(() => onDelete(payment.id)).then(() => setConfirmDelete(null))}>
                    Confirmar borrado
                  </Button>
                ) : (
                  <Button variant="ghost" size="icon" aria-label="Borrar pago" disabled={isBusy} onClick={() => setConfirmDelete(payment.id)}>
                    <Trash2 className="w-4 h-4" />
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </PlatformDialog>
  );
};
