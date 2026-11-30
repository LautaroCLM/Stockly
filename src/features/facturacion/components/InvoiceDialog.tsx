import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { AlertTriangle, Loader2, MessageCircle, Printer, ReceiptText, X } from 'lucide-react';
import { ModalFrame } from '@/components/motion/ModalFrame';
import { Button } from '@/components/ui/Button';
import type { Company } from '@/types';
import { useCompanyLogo } from '@/features/logo/hooks/useCompanyLogo';
import { useDocumentSettings } from '@/features/documentos/hooks/useDocumentSettings';
import { useArcaSettings } from '../hooks/useArcaSettings';
import { useInvoiceDialog } from '../hooks/useInvoiceDialog';
import { invoiceLabel } from '../invoiceFormat';
import type { InvoiceValueResult } from '../invoiceTypes';
import { InvoicePreview } from './InvoicePreview';
import { InvoiceTicket } from './InvoiceTicket';
import { InvoiceA4 } from './InvoiceA4';
import { invoiceWhatsappText } from '../invoiceShare';
import { normalizeArPhone, whatsappUrl } from '@/features/inventario/whatsappTicket';

type PrintFormat = 'ticket' | 'a4';
const FORMAT_KEY = 'stockly:invoice-format';
const storedFormat = (): PrintFormat => (localStorage.getItem(FORMAT_KEY) === 'a4' ? 'a4' : 'ticket');

interface Props {
  company: Company;
  saleNumber: string;
  /** Comprobante ya creado (pendiente, rechazado o autorizado); null para prepararlo con `prepare`. */
  invoiceId: string | null;
  prepare: () => Promise<InvoiceValueResult<string>>;
  onClose: () => void;
  onChanged: () => void;
  /** Pedir el CAE apenas esté preparada (casilla "Facturar" del cobro). */
  autoEmit?: boolean;
  /** Celular del cliente, para mandarle la factura por WhatsApp. */
  customerPhone?: string | null;
}

/** Factura o nota de crédito de una venta: revisar, pedir el CAE a ARCA e imprimir el comprobante autorizado. */
export const InvoiceDialog: React.FC<Props> = ({ company, saleNumber, invoiceId, prepare, onClose, onChanged, autoEmit = false, customerPhone = null }) => {
  const { invoice, step, message, emit } = useInvoiceDialog(company.id, invoiceId, prepare, onChanged, autoEmit);
  const [format, setFormat] = useState<PrintFormat>(storedFormat);
  const chooseFormat = (next: PrintFormat) => { setFormat(next); localStorage.setItem(FORMAT_KEY, next); };
  const { settings } = useDocumentSettings(company.id, true);
  const arca = useArcaSettings(company.id);
  const { logo } = useCompanyLogo(company.id);
  const isSending = step === 'sending';
  const authorized = invoice?.status === 'authorized';
  const docProps = invoice && authorized ? { invoice, company, settings, arca: arca.settings, logo } : null;
  const ticket = docProps ? (format === 'a4' ? <InvoiceA4 {...docProps} /> : <InvoiceTicket {...docProps} />) : null;
  const sendWhatsapp = () => {
    if (!invoice) return;
    const phone = customerPhone ? normalizeArPhone(customerPhone) : null;
    window.open(whatsappUrl(phone, invoiceWhatsappText(invoice, company.name, company.cuit)), '_blank', 'noopener,noreferrer');
  };
  const shownMessage = message ?? (invoice && invoice.status !== 'authorized' ? invoice.arcaMessage : null);

  return (
    <ModalFrame ariaLabel={`Comprobante de la venta ${saleNumber}`} onBackdropClick={isSending ? () => undefined : onClose} panelClassName="max-w-lg print:hidden">
      <div className="p-4 px-6 border-b border-border flex items-center justify-between bg-surface-2/60">
        <div className="flex items-center gap-2">
          <ReceiptText size={18} className="text-primary" />
          <h2 className="text-sm font-bold text-text-primary">
            {invoice ? invoiceLabel(invoice) : 'Factura electrónica'} <span className="font-normal text-text-muted">· venta {saleNumber}</span>
          </h2>
        </div>
        <button type="button" onClick={onClose} disabled={isSending} aria-label="Cerrar" className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2"><X size={18} /></button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-6 space-y-3">
        {step === 'loading' && (
          <div className="flex items-center justify-center gap-2 py-8 text-xs text-text-muted"><Loader2 size={16} className="animate-spin text-primary" /> Preparando el comprobante...</div>
        )}
        {shownMessage && (
          <div role="alert" className="p-3 rounded-lg bg-danger/10 border border-danger/30 text-danger text-xs flex items-start gap-2">
            <AlertTriangle size={15} className="shrink-0 mt-0.5" /><span>{shownMessage}</span>
          </div>
        )}
        {ticket && (
          <div role="radiogroup" aria-label="Formato de impresión" className="flex gap-1.5 text-xs">
            {(['ticket', 'a4'] as const).map((f) => (
              <button key={f} type="button" role="radio" aria-checked={format === f} onClick={() => chooseFormat(f)}
                className={`px-3 py-1 rounded-lg border ${format === f ? 'bg-primary/10 border-primary text-text-primary' : 'bg-surface-2 border-border text-text-secondary'}`}>
                {f === 'ticket' ? 'Ticket 80 mm' : 'Hoja A4'}
              </button>
            ))}
          </div>
        )}
        {ticket ? (format === 'a4' ? <div className="overflow-hidden rounded-lg border border-border bg-white" style={{ zoom: 0.5 }}>{ticket}</div> : ticket)
          : (invoice && <InvoicePreview invoice={invoice} />)}
      </div>

      <div className="p-4 px-6 border-t border-border bg-surface-2/60 flex items-center justify-between gap-3">
        <Button variant="secondary" size="md" onClick={onClose} disabled={isSending}>Cerrar</Button>
        {authorized ? (
          <div className="flex gap-2">
            <Button variant="secondary" size="md" onClick={sendWhatsapp} className="gap-2"><MessageCircle size={16} /><span>WhatsApp</span></Button>
            <Button variant="primary" size="md" onClick={() => window.print()} className="gap-2"><Printer size={16} /><span>Imprimir</span></Button>
          </div>
        ) : invoice?.status === 'pending' ? (
          <Button variant="primary" size="md" onClick={() => void emit()} disabled={isSending} className="gap-2">
            {isSending ? <Loader2 size={16} className="animate-spin" /> : <ReceiptText size={16} />}
            <span>{isSending ? 'Pidiendo el CAE a ARCA...' : invoice.arcaMessage ? 'Reintentar' : invoice.kind === 'credit_note' ? 'Emitir nota de crédito' : 'Emitir factura'}</span>
          </Button>
        ) : null}
      </div>
      {ticket && createPortal(<div id="print-root" className={format === 'a4' ? 'print-a4' : undefined}>{ticket}</div>, document.body)}
    </ModalFrame>
  );
};
