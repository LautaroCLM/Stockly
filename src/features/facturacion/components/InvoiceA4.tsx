import React from 'react';
import type { Company } from '@/types';
import { formatCurrency, formatDateShort, formatNumber } from '@/lib/formatters';
import { TAX_CONDITION_LABELS, type DocumentSettings } from '@/features/documentos/types';
import type { ArcaSettings } from '../types';
import type { InvoiceDetail } from '../invoiceTypes';
import { arcaQrUrl, displayUnitPrice, formatInvoiceNumber, receiverDocLabel } from '../invoiceFormat';
import { CUSTOMER_VAT_CONDITION_LABELS, formatVatRate, toCustomerVatCondition, toVatRate } from '../vat';
import { useArcaQr } from '../hooks/useArcaQr';

interface Props {
  invoice: InvoiceDetail;
  company: Company;
  settings: DocumentSettings;
  arca: ArcaSettings;
  logo: string | null;
}

const CELL = 'border border-black px-2 py-1';

/** Factura o nota de crédito en hoja A4: formato clásico con la letra al centro, ítems, IVA, CAE y QR. */
export const InvoiceA4: React.FC<Props> = ({ invoice, company, settings, arca, logo }) => {
  const qr = useArcaQr(arcaQrUrl(invoice, company.cuit), 220);
  const isA = invoice.letter === 'A';
  const doc = receiverDocLabel(invoice.receiverDocType, invoice.receiverDocNumber);
  const title = invoice.kind === 'credit_note' ? 'NOTA DE CRÉDITO' : 'FACTURA';

  return (
    <div className="bg-white text-black text-[11px] leading-snug w-[190mm] min-h-[270mm] mx-auto p-0 font-sans">
      {invoice.environment === 'homologacion' && (
        <div className="mb-2 border-2 border-black text-center font-bold py-1">COMPROBANTE DE PRUEBA - SIN VALIDEZ FISCAL</div>
      )}
      <div className="grid grid-cols-[1fr_auto_1fr] border border-black">
        <div className="p-3 space-y-0.5">
          {logo && <img src={logo} alt="" className="max-h-16 max-w-[60%] object-contain mb-1" />}
          <div className="text-base font-bold uppercase">{company.name}</div>
          {settings.address && <div>{settings.address}</div>}
          <div>{TAX_CONDITION_LABELS[settings.taxCondition]}</div>
        </div>
        <div className="flex flex-col items-center border-x border-black px-4 pt-2">
          <div className="w-14 h-14 border-2 border-black flex items-center justify-center text-4xl font-bold">{invoice.letter}</div>
          <div className="text-[9px] mt-1">COD. {String(invoice.invoiceType).padStart(2, '0')}</div>
        </div>
        <div className="p-3 space-y-0.5">
          <div className="text-base font-bold">{title}</div>
          <div>N° {formatInvoiceNumber(invoice.pointOfSale, invoice.number)}</div>
          <div>Fecha: {formatDateShort(invoice.issueDate)}</div>
          <div>CUIT: {company.cuit}</div>
          {arca.grossIncomeNumber && <div>Ingresos Brutos: {arca.grossIncomeNumber}</div>}
          {arca.activityStartDate && <div>Inicio de actividades: {formatDateShort(arca.activityStartDate)}</div>}
        </div>
      </div>

      <div className="border-x border-b border-black p-3 grid grid-cols-2 gap-x-4 gap-y-0.5">
        <div><strong>Señor/es:</strong> {invoice.receiverName}</div>
        <div><strong>{doc || 'Documento: —'}</strong></div>
        <div><strong>Condición frente al IVA:</strong> {CUSTOMER_VAT_CONDITION_LABELS[toCustomerVatCondition(invoice.receiverVatCondition)]}</div>
        <div><strong>Domicilio:</strong> {invoice.receiverAddress ?? '—'}</div>
        {invoice.associated && (
          <div className="col-span-2">
            <strong>Comprobante asociado:</strong> Factura {invoice.associated.letter} {formatInvoiceNumber(invoice.associated.pointOfSale, invoice.associated.number)}
          </div>
        )}
      </div>

      <table className="w-full mt-3 border-collapse">
        <thead>
          <tr className="bg-zinc-100 text-left">
            <th className={`${CELL} w-16 text-right`}>Cant.</th>
            <th className={CELL}>Descripción</th>
            <th className={`${CELL} w-28 text-right`}>{isA ? 'Precio unit. (neto)' : 'Precio unit.'}</th>
            {isA && <th className={`${CELL} w-16 text-right`}>IVA</th>}
            <th className={`${CELL} w-28 text-right`}>Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {invoice.items.map((item) => (
            <tr key={item.position}>
              <td className={`${CELL} text-right tabular-nums`}>{formatNumber(item.quantity)}</td>
              <td className={CELL}>{item.description}</td>
              <td className={`${CELL} text-right tabular-nums`}>{formatCurrency(displayUnitPrice(invoice.letter, item.unitPrice, item.vatRate))}</td>
              {isA && <td className={`${CELL} text-right`}>{formatVatRate(toVatRate(item.vatRate))}</td>}
              <td className={`${CELL} text-right tabular-nums`}>{formatCurrency(item.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>

      <div className="mt-3 flex justify-end">
        <div className="w-80 border border-black p-3 space-y-1">
          {invoice.discount > 0 && <div className="flex justify-between"><span>Descuento</span><span>-{formatCurrency(invoice.discount)}</span></div>}
          {isA && <div className="flex justify-between"><span>Neto gravado</span><span>{formatCurrency(invoice.netAmount)}</span></div>}
          {isA && invoice.vatLines.map((v) => (
            <div key={v.vatRate} className="flex justify-between"><span>IVA {formatVatRate(toVatRate(v.vatRate))}</span><span>{formatCurrency(v.vatAmount)}</span></div>
          ))}
          <div className="flex justify-between text-sm font-bold border-t border-black pt-1"><span>TOTAL</span><span>{formatCurrency(invoice.totalAmount)}</span></div>
          {invoice.letter === 'B' && <div className="flex justify-between text-[10px]"><span>IVA contenido (Ley 27.743)</span><span>{formatCurrency(invoice.vatAmount)}</span></div>}
        </div>
      </div>

      <div className="mt-6 flex items-end gap-4 border-t border-black pt-3">
        {qr && <img src={qr} alt="Código QR de ARCA" className="w-28 h-28" />}
        <div className="space-y-0.5">
          <div className="font-bold">Comprobante autorizado por ARCA</div>
          {invoice.cae && <div>CAE N°: {invoice.cae}</div>}
          {invoice.caeExpiresAt && <div>Fecha de vto. del CAE: {formatDateShort(invoice.caeExpiresAt)}</div>}
          {isA && invoice.receiverVatCondition === 'monotributo' && (
            <div className="text-[9px] max-w-md">
              El crédito fiscal discriminado en el presente comprobante sólo podrá ser computado a efectos del Régimen de
              Sostenimiento e Inclusión Fiscal para Pequeños Contribuyentes de la Ley N° 27.618.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
