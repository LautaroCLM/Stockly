import { formatCurrency, formatDateShort } from '@/lib/formatters';
import { arcaQrUrl, invoiceLabel } from './invoiceFormat';
import type { InvoiceDetail } from './invoiceTypes';

/**
 * Mensaje de WhatsApp con la factura: comprobante, importe, CAE y el enlace oficial de ARCA para
 * verificarla (el mismo del QR). WhatsApp no permite adjuntar archivos desde un enlace.
 */
export function invoiceWhatsappText(invoice: InvoiceDetail, companyName: string, issuerCuit: string): string {
  const what = invoice.kind === 'credit_note' ? 'la nota de crédito' : 'la factura';
  // A un consumidor final sin nombre se lo saluda sin nombre
  const name = invoice.receiverName && !/^consumidor final$/i.test(invoice.receiverName.trim()) ? ` ${invoice.receiverName}` : '';
  const lines = [
    `Hola${name}, te enviamos ${what} de ${companyName}:`,
    `${invoiceLabel(invoice)} del ${formatDateShort(invoice.issueDate)}`,
    `Total: ${formatCurrency(invoice.totalAmount)}`,
  ];
  if (invoice.cae) lines.push(`CAE: ${invoice.cae}${invoice.caeExpiresAt ? ` (vence ${formatDateShort(invoice.caeExpiresAt)})` : ''}`);
  const url = arcaQrUrl(invoice, issuerCuit);
  if (url) lines.push('', `Podés verificarla en ARCA: ${url}`);
  if (invoice.environment === 'homologacion') lines.push('', '(Comprobante de prueba, sin validez fiscal)');
  return lines.join('\n');
}
