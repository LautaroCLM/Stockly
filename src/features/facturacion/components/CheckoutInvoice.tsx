import React from 'react';
import { AnimatePresence } from 'motion/react';
import { ReceiptText } from 'lucide-react';
import type { Company } from '@/types';
import type { Customer } from '@/features/clientes/types';
import { prepareInvoiceRpc } from '../api/invoicesApi';
import type { CheckoutInvoicing } from '../hooks/useCheckoutInvoicing';
import { InvoiceDialog } from './InvoiceDialog';

/** Casilla "Facturar" en la ventana de cobro (solo si la empresa puede facturar). */
export const CheckoutInvoiceToggle: React.FC<{ invoicing: CheckoutInvoicing; disabled?: boolean }> = ({ invoicing, disabled }) => {
  if (!invoicing.available) return null;
  return (
    <label className="flex items-center justify-between gap-3 p-3 rounded-xl border border-border bg-surface-2/40 cursor-pointer">
      <span className="flex items-center gap-2 text-xs font-semibold text-text-secondary">
        <ReceiptText size={14} className="text-primary" />Emitir factura electrónica
      </span>
      <input type="checkbox" checked={invoicing.wanted} disabled={disabled} onChange={(e) => invoicing.setWanted(e.target.checked)}
        aria-label="Emitir factura electrónica al confirmar la venta" className="w-4 h-4 accent-primary" />
    </label>
  );
};

interface Props {
  company: Company;
  customers: readonly Customer[];
  invoicing: CheckoutInvoicing;
}

/** Después de cobrar con "Facturar" marcado: prepara la factura y pide el CAE sola. */
export const CheckoutInvoiceDialog: React.FC<Props> = ({ company, customers, invoicing }) => {
  const sale = invoicing.saleToInvoice;
  return (
    <AnimatePresence>
      {sale && (
        <InvoiceDialog key={sale.id} company={company} saleNumber={sale.saleNumber} invoiceId={null} autoEmit
          prepare={() => prepareInvoiceRpc(company.id, sale.id)} onClose={invoicing.clear} onChanged={() => undefined}
          customerPhone={customers.find((c) => c.id === sale.customerId)?.phone ?? null} />
      )}
    </AnimatePresence>
  );
};
