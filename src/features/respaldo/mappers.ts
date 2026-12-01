import { formatCurrency, formatDateShort, formatDateTime } from '@/lib/formatters';
import { paymentMethodLabel } from '@/features/inventario/paymentMethods';
import type { ExportCell, ExportTable } from '@/features/inventario/excel/exportRows';

/** Filas de la base ya leídas (solo lo que cada hoja necesita). Los importes llegan como número o texto. */
type Num = number | string;
type Json = unknown;

const num = (value: Num | null | undefined): number => Number(value ?? 0);
const text = (value: string | null | undefined): string | null => (value && value.trim() !== '' ? value : null);
const yesNo = (value: boolean): string => (value ? 'Activo' : 'Inactivo');
const dateTime = (value: string | null | undefined): string | null => (value ? formatDateTime(value) : null);
const dateOnly = (value: string | null | undefined): string | null => (value ? formatDateShort(value) : null);

const SALE_STATUS: Record<string, string> = { completed: 'Completada', cancelled: 'Anulada' };
const PURCHASE_STATUS: Record<string, string> = { completed: 'Completada', cancelled: 'Anulada' };
const ACTIVE_STATUS: Record<string, string> = { active: 'Activo', completed: 'Completado', voided: 'Anulado', cancelled: 'Anulado' };

/** "Efectivo $ 1.000,00 + Transferencia $ 500,00" a partir del JSON de pagos de una venta o un cobro. */
export function paymentsText(payments: Json): string | null {
  if (!Array.isArray(payments)) return null;
  const parts = payments.flatMap((p) => {
    if (!p || typeof p !== 'object') return [];
    const { method, amount } = p as { method?: unknown; amount?: unknown };
    return [`${paymentMethodLabel(String(method ?? ''))} ${formatCurrency(Number(amount ?? 0))}`];
  });
  return parts.length > 0 ? parts.join(' + ') : null;
}

export interface ProductRow {
  id: string; sku: string; name: string; barcode: string | null; unit: string; selling_price: Num; current_stock: Num; min_stock: Num;
  is_active: boolean; category_id: string | null; supplier_id: string | null;
}
export function productsTable(products: ProductRow[], costs: Map<string, number>, categories: Map<string, string>, suppliers: Map<string, string>): ExportTable {
  return {
    headers: ['SKU', 'Producto', 'Código de barras', 'Categoría', 'Proveedor', 'Unidad', 'Precio de venta', 'Costo', 'Stock', 'Stock mínimo', 'Estado'],
    rows: products.map((p): ExportCell[] => [
      p.sku, p.name, text(p.barcode), p.category_id ? categories.get(p.category_id) ?? null : null,
      p.supplier_id ? suppliers.get(p.supplier_id) ?? null : null, p.unit, num(p.selling_price), costs.get(p.id) ?? null,
      num(p.current_stock), num(p.min_stock), yesNo(p.is_active),
    ]),
  };
}

export const categoriesTable = (rows: { name: string; description: string | null; is_active: boolean }[]): ExportTable => ({
  headers: ['Categoría', 'Descripción', 'Estado'],
  rows: rows.map((r): ExportCell[] => [r.name, text(r.description), yesNo(r.is_active)]),
});

export const suppliersTable = (rows: { name: string; contact_name: string | null; email: string | null; phone: string | null; address: string | null; tax_id: string | null; is_active: boolean }[]): ExportTable => ({
  headers: ['Proveedor', 'Contacto', 'Correo', 'Teléfono', 'Dirección', 'CUIT', 'Estado'],
  rows: rows.map((r): ExportCell[] => [r.name, text(r.contact_name), text(r.email), text(r.phone), text(r.address), text(r.tax_id), yesNo(r.is_active)]),
});

export const customersTable = (rows: { name: string; identification_type: string; tax_id: string | null; vat_condition: string | null; email: string | null; phone: string | null; address: string | null; notes: string | null; is_municipality: boolean; is_active: boolean }[]): ExportTable => ({
  headers: ['Cliente', 'Tipo de documento', 'Documento', 'Condición de IVA', 'Correo', 'Teléfono', 'Dirección', 'Notas', 'Municipio u organismo', 'Estado'],
  rows: rows.map((r): ExportCell[] => [r.name, r.identification_type, text(r.tax_id), text(r.vat_condition), text(r.email), text(r.phone), text(r.address), text(r.notes), r.is_municipality ? 'Sí' : 'No', yesNo(r.is_active)]),
});

export interface SaleRow {
  sale_number: string; created_at: string; status: string; subtotal: Num; discount: Num; total_amount: Num; payments: Json;
  notes: string | null; cancel_reason: string | null; customer: { name: string } | null;
  sale_items: { quantity: Num; unit_price: Num; subtotal: Num; description: string | null; product: { name: string; sku: string } | null }[];
}
export function salesTables(sales: SaleRow[]): { sales: ExportTable; items: ExportTable } {
  return {
    sales: {
      headers: ['N° de venta', 'Fecha', 'Estado', 'Cliente', 'Subtotal', 'Descuento', 'Total', 'Medios de pago', 'Notas', 'Motivo de anulación'],
      rows: sales.map((s): ExportCell[] => [
        s.sale_number, dateTime(s.created_at), SALE_STATUS[s.status] ?? s.status, s.customer?.name ?? 'Consumidor final',
        num(s.subtotal), num(s.discount), num(s.total_amount), paymentsText(s.payments), text(s.notes), text(s.cancel_reason),
      ]),
    },
    items: {
      headers: ['N° de venta', 'SKU', 'Producto', 'Cantidad', 'Precio unitario', 'Subtotal'],
      rows: sales.flatMap((s) => s.sale_items.map((i): ExportCell[] => [
        s.sale_number, i.product?.sku ?? null, i.product?.name ?? i.description ?? 'Artículo', num(i.quantity), num(i.unit_price), num(i.subtotal),
      ])),
    },
  };
}

export interface PurchaseRow {
  purchase_number: string; purchase_date: string; status: string; invoice_number: string | null; subtotal: Num; total_amount: Num;
  notes: string | null; supplier: { name: string } | null;
  purchase_items: { quantity: Num; unit_cost: Num; subtotal: Num; lot_code: string | null; expires_on: string | null; product: { name: string; sku: string } | null }[];
}
export function purchasesTables(purchases: PurchaseRow[]): { purchases: ExportTable; items: ExportTable } {
  return {
    purchases: {
      headers: ['N° de compra', 'Fecha', 'Estado', 'Proveedor', 'N° de factura', 'Subtotal', 'Total', 'Notas'],
      rows: purchases.map((p): ExportCell[] => [
        p.purchase_number, dateOnly(p.purchase_date), PURCHASE_STATUS[p.status] ?? p.status, p.supplier?.name ?? null,
        text(p.invoice_number), num(p.subtotal), num(p.total_amount), text(p.notes),
      ]),
    },
    items: {
      headers: ['N° de compra', 'SKU', 'Producto', 'Cantidad', 'Costo unitario', 'Subtotal', 'Lote', 'Vencimiento'],
      rows: purchases.flatMap((p) => p.purchase_items.map((i): ExportCell[] => [
        p.purchase_number, i.product?.sku ?? null, i.product?.name ?? 'Producto', num(i.quantity), num(i.unit_cost), num(i.subtotal),
        text(i.lot_code), dateOnly(i.expires_on),
      ])),
    },
  };
}

export const expensesTable = (rows: { expense_date: string; category: string; description: string | null; amount: Num; payment_method: string; status: string; void_reason: string | null; supplier: { name: string } | null; machine: { name: string } | null }[]): ExportTable => ({
  headers: ['Fecha', 'Categoría', 'Descripción', 'Importe', 'Medio de pago', 'Proveedor', 'Máquina', 'Estado', 'Motivo de anulación'],
  rows: rows.map((r): ExportCell[] => [
    dateOnly(r.expense_date), r.category, text(r.description), num(r.amount), paymentMethodLabel(r.payment_method), r.supplier?.name ?? null,
    r.machine?.name ?? null, ACTIVE_STATUS[r.status] ?? r.status, text(r.void_reason),
  ]),
});

export interface PaymentRow { created_at: string; amount: Num; payments: Json; notes: string | null; status: string; void_reason: string | null }
export const paymentsTable = (rows: (PaymentRow & { party: { name: string } | null })[], partyLabel: string): ExportTable => ({
  headers: ['Fecha', partyLabel, 'Importe', 'Medios de pago', 'Notas', 'Estado', 'Motivo de anulación'],
  rows: rows.map((r): ExportCell[] => [dateTime(r.created_at), r.party?.name ?? null, num(r.amount), paymentsText(r.payments), text(r.notes), ACTIVE_STATUS[r.status] ?? r.status, text(r.void_reason)]),
});

export const cashSessionsTable = (rows: { opened_at: string; closed_at: string | null; status: string; opening_amount: Num; cash_sales_amount: Num | null; cash_refunds_amount: Num | null; cash_in_amount: Num | null; cash_out_amount: Num | null; expected_amount: Num | null; counted_amount: Num | null; difference_amount: Num | null; closing_notes: string | null }[]): ExportTable => ({
  headers: ['Apertura', 'Cierre', 'Estado', 'Fondo inicial', 'Ventas en efectivo', 'Devoluciones', 'Ingresos', 'Retiros', 'Esperado', 'Contado', 'Diferencia', 'Notas de cierre'],
  rows: rows.map((r): ExportCell[] => [
    dateTime(r.opened_at), dateTime(r.closed_at), r.status === 'open' ? 'Abierta' : 'Cerrada', num(r.opening_amount),
    r.closed_at ? num(r.cash_sales_amount) : null, r.closed_at ? num(r.cash_refunds_amount) : null, r.closed_at ? num(r.cash_in_amount) : null,
    r.closed_at ? num(r.cash_out_amount) : null, r.closed_at ? num(r.expected_amount) : null, r.closed_at ? num(r.counted_amount) : null,
    r.closed_at ? num(r.difference_amount) : null, text(r.closing_notes),
  ]),
});

const REASONS: Record<string, string> = {
  initial_load: 'Carga inicial', import: 'Importación', purchase: 'Compra', physical_count: 'Conteo físico', loss_damage: 'Pérdida o rotura',
  internal_use: 'Uso interno', sale: 'Venta', cancellation: 'Anulación', purchase_cancellation: 'Anulación de compra', sale_return: 'Devolución',
  transfer_in: 'Transferencia (entrada)', transfer_out: 'Transferencia (salida)',
};
export const stockMovementsTable = (rows: { created_at: string; direction: string; reason: string; quantity: Num; previous_stock: Num | null; new_stock: Num | null; reference_doc: string | null; notes: string | null; lot_code: string | null; product: { name: string; sku: string } | null; warehouse: { name: string } | null }[]): ExportTable => ({
  headers: ['Fecha', 'SKU', 'Producto', 'Movimiento', 'Motivo', 'Cantidad', 'Stock anterior', 'Stock nuevo', 'Depósito', 'Documento', 'Lote', 'Notas'],
  rows: rows.map((r): ExportCell[] => [
    dateTime(r.created_at), r.product?.sku ?? null, r.product?.name ?? null, r.direction === 'increase' ? 'Entrada' : 'Salida', REASONS[r.reason] ?? r.reason,
    num(r.quantity), r.previous_stock === null ? null : num(r.previous_stock), r.new_stock === null ? null : num(r.new_stock), r.warehouse?.name ?? null,
    text(r.reference_doc), text(r.lot_code), text(r.notes),
  ]),
});

export const employeesTable = (rows: { full_name: string; document_number: string | null; job_title: string | null; phone: string | null; hire_date: string | null; status: string; commission_percent: Num | null; notes: string | null }[]): ExportTable => ({
  headers: ['Nombre', 'Documento', 'Puesto', 'Teléfono', 'Ingreso', 'Estado', 'Comisión (%)', 'Notas'],
  rows: rows.map((r): ExportCell[] => [r.full_name, text(r.document_number), text(r.job_title), text(r.phone), dateOnly(r.hire_date), ACTIVE_STATUS[r.status] ?? r.status, r.commission_percent === null ? null : num(r.commission_percent), text(r.notes)]),
});
