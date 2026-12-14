import React, { useState } from 'react';
import { Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { FormField } from '@/components/shared/FormParts';
import { localDateInputValue } from '@/lib/localDate';
import { CASH_FIELD_CLASS, CashFormError, CashModalShell } from '@/features/caja/components/CashModalShell';
import { KIND_CONFIG } from '../kindConfig';
import { validateOrder } from '../serviceMath';
import type { ServiceActionResult, ServiceKind, ServiceOrder, ServiceOrderInput } from '../types';

interface OrderFormModalProps {
  kind: ServiceKind;
  order: ServiceOrder | null;
  onClose: () => void;
  onSubmit: (input: ServiceOrderInput) => Promise<ServiceActionResult>;
}

const toInput = (kind: ServiceKind, o: ServiceOrder | null): ServiceOrderInput => ({
  orderId: o?.id ?? null, kind, date: o?.date ?? localDateInputValue(), clientName: o?.clientName ?? '',
  clientPhone: o?.clientPhone ?? '', address: o?.address ?? '', description: o?.description ?? '',
  expedientNumber: o?.expedientNumber ?? '', purchaseOrder: o?.purchaseOrder ?? '',
  total: o ? String(o.total).replace('.', ',') : '', dueDate: o?.dueDate ?? '', notes: o?.notes ?? '',
});

type TextKey = 'clientName' | 'clientPhone' | 'address' | 'description' | 'expedientNumber' | 'purchaseOrder' | 'total' | 'notes';

/** Alta y edición de un servicio de Atmosférico o una orden del Municipio. */
export const OrderFormModal: React.FC<OrderFormModalProps> = ({ kind, order, onClose, onSubmit }) => {
  const config = KIND_CONFIG[kind];
  const isAtmo = kind === 'atmosferico';
  const [values, setValues] = useState<ServiceOrderInput>(() => toInput(kind, order));
  const [error, setError] = useState<{ message: string; uncertain?: boolean } | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const set = (key: keyof ServiceOrderInput, value: string) => setValues((v) => ({ ...v, [key]: value }));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateOrder(values, localDateInputValue(), order?.paidTotal ?? 0);
    if (problem) return setError({ message: problem });
    setIsSubmitting(true);
    setError(null);
    const result = await onSubmit(values);
    setIsSubmitting(false);
    if (result.ok) onClose();
    else setError({ message: result.message, uncertain: result.uncertain });
  };

  const text = (key: TextKey, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}, required = false) => (
    <FormField id={`order-${key}`} label={label} required={required}>
      <input id={`order-${key}`} value={values[key]} onChange={(e) => set(key, e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS} {...props} />
    </FormField>
  );
  const date = (key: 'date' | 'dueDate', label: string, required = false) => (
    <FormField id={`order-${key}`} label={label} required={required}>
      <input id={`order-${key}`} type="date" value={values[key]} max={key === 'date' ? localDateInputValue() : undefined}
        onChange={(e) => set(key, e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS} />
    </FormField>
  );

  return (
    <CashModalShell title={order ? `Editar ${config.item} #${order.number}` : config.newLabel} icon={<config.icon size={18} />}
      isBusy={isSubmitting} onClose={onClose}>
      <form onSubmit={handleSubmit} className="p-6 space-y-3 text-xs">
        <div className="grid grid-cols-2 gap-3">
          {date('date', 'Fecha', true)}
          {date('dueDate', 'Fecha estimada de cobro')}
        </div>
        {isAtmo ? (
          <>
            <div className="grid grid-cols-2 gap-3">
              {text('clientName', 'Cliente / Organismo', { maxLength: 120 }, true)}
              {text('clientPhone', 'Teléfono', { maxLength: 40, inputMode: 'tel' })}
            </div>
            {text('address', 'Dirección', { maxLength: 200 })}
            {text('description', 'Descripción del servicio', { maxLength: 300, placeholder: 'Desagote, limpieza de cámara...' })}
          </>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-3">
              {text('expedientNumber', 'N.º de expediente', { maxLength: 60 })}
              {text('purchaseOrder', 'Orden de compra', { maxLength: 60 })}
            </div>
            {text('clientName', 'Área u organismo', { maxLength: 120, placeholder: 'Ej. Secretaría de Obras Públicas' })}
            {text('description', 'Detalle de la entrega', { maxLength: 300 })}
          </>
        )}
        {text('total', 'Total ($)', { inputMode: 'decimal', placeholder: '0,00' }, true)}
        {text('notes', 'Observaciones', { maxLength: 500 })}
        {order && order.paidTotal > 0 && <p className="text-text-muted">Ya tiene cobros: el total no puede quedar por debajo de lo cobrado.</p>}
        <CashFormError message={error?.message ?? null} uncertain={error?.uncertain} />
        <div className="modal-sticky-footer flex justify-end gap-2.5">
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={isSubmitting}>Cancelar</Button>
          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="gap-1.5">
            {isSubmitting && <Loader2 size={14} className="animate-spin" />}
            <span>{order ? 'Guardar cambios' : `Crear ${config.item}`}</span>
          </Button>
        </div>
      </form>
    </CashModalShell>
  );
};
