import { supabase } from '@/lib/supabase';
import { fetchAllRows } from '@/lib/fetchAllRows';
import type { ExportTable } from '@/features/inventario/excel/exportRows';
import type { BackupOptionId, BackupPeriod } from './backupOptions';
import { periodStart } from './backupOptions';
import * as map from './mappers';

export interface BackupSheet {
  name: string;
  table: ExportTable;
}

/** Lee todas las filas de una consulta (por páginas) o falla con un mensaje claro. */
async function all<T>(label: string, page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: { message: string } | null }>): Promise<T[]> {
  const { data, error } = await fetchAllRows(page);
  if (error) throw new Error(`No se pudo leer ${label}: ${error.message}`);
  return data;
}

const idMap = (rows: { id: string; name: string }[]) => new Map(rows.map((r) => [r.id, r.name]));

async function products(companyId: string): Promise<BackupSheet[]> {
  const [prods, cats, sups, costs] = await Promise.all([
    all('los productos', (f, t) => supabase.from('products').select('id, sku, name, barcode, unit, selling_price, current_stock, min_stock, is_active, category_id, supplier_id')
      .eq('company_id', companyId).order('name').order('id').range(f, t)),
    all('las categorías', (f, t) => supabase.from('categories').select('id, name, description, is_active').eq('company_id', companyId).order('name').order('id').range(f, t)),
    all('los proveedores', (f, t) => supabase.from('suppliers').select('id, name').eq('company_id', companyId).order('id').range(f, t)),
    all('los costos', (f, t) => supabase.from('product_costs').select('product_id, cost_price').eq('company_id', companyId).order('product_id').range(f, t)),
  ]);
  const costMap = new Map(costs.map((c) => [c.product_id, Number(c.cost_price)]));
  return [
    { name: 'Productos', table: map.productsTable(prods, costMap, idMap(cats), idMap(sups)) },
    { name: 'Categorías', table: map.categoriesTable(cats) },
  ];
}

async function suppliers(companyId: string): Promise<BackupSheet[]> {
  const rows = await all('los proveedores', (f, t) => supabase.from('suppliers').select('name, contact_name, email, phone, address, tax_id, is_active')
    .eq('company_id', companyId).order('name').order('id').range(f, t));
  return [{ name: 'Proveedores', table: map.suppliersTable(rows) }];
}

async function customers(companyId: string): Promise<BackupSheet[]> {
  const rows = await all('los clientes', (f, t) => supabase.from('customers')
    .select('name, identification_type, tax_id, vat_condition, email, phone, address, notes, is_municipality, is_active')
    .eq('company_id', companyId).order('name').order('id').range(f, t));
  return [{ name: 'Clientes', table: map.customersTable(rows) }];
}

async function sales(companyId: string, from: string | null): Promise<BackupSheet[]> {
  const rows = await all('las ventas', (a, b) => {
    let q = supabase.from('sales')
      .select('sale_number, created_at, status, subtotal, discount, total_amount, payments, notes, cancel_reason, customer:customers(name), sale_items(quantity, unit_price, subtotal, description, product:products(name, sku))')
      .eq('company_id', companyId);
    if (from) q = q.gte('created_at', `${from}T00:00:00`);
    return q.order('created_at', { ascending: false }).order('id').range(a, b);
  });
  const t = map.salesTables(rows);
  return [{ name: 'Ventas', table: t.sales }, { name: 'Detalle de ventas', table: t.items }];
}

async function purchases(companyId: string, from: string | null): Promise<BackupSheet[]> {
  const rows = await all('las compras', (a, b) => {
    let q = supabase.from('purchases')
      .select('purchase_number, purchase_date, status, invoice_number, subtotal, total_amount, notes, supplier:suppliers(name), purchase_items(quantity, unit_cost, subtotal, lot_code, expires_on, product:products(name, sku))')
      .eq('company_id', companyId);
    if (from) q = q.gte('purchase_date', from);
    return q.order('purchase_date', { ascending: false }).order('id').range(a, b);
  });
  const t = map.purchasesTables(rows);
  return [{ name: 'Compras', table: t.purchases }, { name: 'Detalle de compras', table: t.items }];
}

async function expenses(companyId: string, from: string | null): Promise<BackupSheet[]> {
  const rows = await all('los gastos', (a, b) => {
    let q = supabase.from('expenses')
      .select('expense_date, category, description, amount, payment_method, status, void_reason, supplier:suppliers(name), machine:machines(name)')
      .eq('company_id', companyId);
    if (from) q = q.gte('expense_date', from);
    return q.order('expense_date', { ascending: false }).order('id').range(a, b);
  });
  return [{ name: 'Gastos', table: map.expensesTable(rows) }];
}

async function payments(companyId: string, from: string | null): Promise<BackupSheet[]> {
  const fromTs = from ? `${from}T00:00:00` : null;
  const [fromCustomers, toSuppliers] = await Promise.all([
    all('los cobros', (a, b) => {
      let q = supabase.from('customer_payments').select('created_at, amount, payments, notes, status, void_reason, party:customers(name)').eq('company_id', companyId);
      if (fromTs) q = q.gte('created_at', fromTs);
      return q.order('created_at', { ascending: false }).order('id').range(a, b);
    }),
    all('los pagos a proveedores', (a, b) => {
      let q = supabase.from('supplier_payments').select('created_at, amount, payments, notes, status, void_reason, party:suppliers(name)').eq('company_id', companyId);
      if (fromTs) q = q.gte('created_at', fromTs);
      return q.order('created_at', { ascending: false }).order('id').range(a, b);
    }),
  ]);
  return [
    { name: 'Cobros de clientes', table: map.paymentsTable(fromCustomers, 'Cliente') },
    { name: 'Pagos a proveedores', table: map.paymentsTable(toSuppliers, 'Proveedor') },
  ];
}

async function cash(companyId: string, from: string | null): Promise<BackupSheet[]> {
  const rows = await all('los cierres de caja', (a, b) => {
    let q = supabase.from('cash_sessions')
      .select('opened_at, closed_at, status, opening_amount, cash_sales_amount, cash_refunds_amount, cash_in_amount, cash_out_amount, expected_amount, counted_amount, difference_amount, closing_notes')
      .eq('company_id', companyId);
    if (from) q = q.gte('opened_at', `${from}T00:00:00`);
    return q.order('opened_at', { ascending: false }).order('id').range(a, b);
  });
  return [{ name: 'Cierres de caja', table: map.cashSessionsTable(rows) }];
}

async function movements(companyId: string, from: string | null): Promise<BackupSheet[]> {
  const rows = await all('los movimientos de stock', (a, b) => {
    let q = supabase.from('stock_movements')
      .select('created_at, direction, reason, quantity, previous_stock, new_stock, reference_doc, notes, lot_code, product:products(name, sku), warehouse:warehouses(name)')
      .eq('company_id', companyId);
    if (from) q = q.gte('created_at', `${from}T00:00:00`);
    return q.order('created_at', { ascending: false }).order('id').range(a, b);
  });
  return [{ name: 'Movimientos de stock', table: map.stockMovementsTable(rows) }];
}

async function employees(companyId: string): Promise<BackupSheet[]> {
  const rows = await all('los empleados', (a, b) => supabase.from('employees')
    .select('full_name, document_number, job_title, phone, hire_date, status, commission_percent, notes')
    .eq('company_id', companyId).order('full_name').order('id').range(a, b));
  return [{ name: 'Empleados', table: map.employeesTable(rows) }];
}

/** Lee lo elegido y arma las hojas. `onProgress` avisa cada bloque terminado (para la barra de avance). */
export async function buildBackupSheets(
  companyId: string, selected: readonly BackupOptionId[], period: BackupPeriod, onProgress: (done: number, total: number, label: string) => void
): Promise<BackupSheet[]> {
  const from = periodStart(period);
  const readers: Record<BackupOptionId, () => Promise<BackupSheet[]>> = {
    productos: () => products(companyId), proveedores: () => suppliers(companyId), clientes: () => customers(companyId),
    ventas: () => sales(companyId, from), compras: () => purchases(companyId, from), gastos: () => expenses(companyId, from),
    cobros: () => payments(companyId, from), caja: () => cash(companyId, from), movimientos: () => movements(companyId, from),
    empleados: () => employees(companyId),
  };
  const result: BackupSheet[] = [];
  for (const [index, id] of selected.entries()) {
    onProgress(index, selected.length, id);
    result.push(...(await readers[id]()));
  }
  onProgress(selected.length, selected.length, 'listo');
  return result;
}
