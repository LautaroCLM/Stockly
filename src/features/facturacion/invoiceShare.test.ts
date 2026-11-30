import { describe, expect, it } from 'vitest';
import { invoiceWhatsappText } from './invoiceShare';
import type { InvoiceDetail } from './invoiceTypes';

const INV: InvoiceDetail = {
  id: 'i', saleId: 's', kind: 'invoice', saleReturnId: null, associated: null, letter: 'B', pointOfSale: 3, number: 16, status: 'authorized', arcaMessage: null, createdAt: '',
  environment: 'produccion', invoiceType: 6, issueDate: '2026-11-27', receiverDocType: 99, receiverDocNumber: '0',
  receiverName: 'Municipalidad de Pilar', receiverVatCondition: 'exento', receiverAddress: null, subtotal: 5000,
  discount: 0, netAmount: 4132.23, vatAmount: 867.77, totalAmount: 5000, cae: '76123456789012', caeExpiresAt: '2026-12-07',
  items: [], vatLines: [],
};

describe('invoiceWhatsappText', () => {
  it('incluye comprobante, total, CAE y el enlace de verificación de ARCA', () => {
    const text = invoiceWhatsappText(INV, 'Ferretería Prueba', '20-32964233-0');
    expect(text).toContain('Hola Municipalidad de Pilar, te enviamos la factura de Ferretería Prueba:');
    expect(text).toContain('Factura B 00003-00000016 del 27/11/2026');
    expect(text).toContain('CAE: 76123456789012 (vence 07/12/2026)');
    expect(text).toContain('https://www.afip.gob.ar/fe/qr/?p=');
    expect(text).not.toContain('sin validez fiscal');
  });

  it('avisa si es de prueba y nombra la nota de crédito', () => {
    const text = invoiceWhatsappText({ ...INV, kind: 'credit_note', environment: 'homologacion' }, 'X', '20329642330');
    expect(text).toContain('te enviamos la nota de crédito de X');
    expect(text).toContain('sin validez fiscal');
  });

  it('a un consumidor final lo saluda sin nombre', () => {
    expect(invoiceWhatsappText({ ...INV, receiverName: 'Consumidor final' }, 'X', '20329642330')).toMatch(/^Hola, te enviamos/);
  });
});
