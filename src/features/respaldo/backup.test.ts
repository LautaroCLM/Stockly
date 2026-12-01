import { describe, expect, it } from 'vitest';
import { buildWorkbook } from '@/features/inventario/excel/excelIO';
import { BACKUP_OPTIONS, backupFileName, defaultBackupSelection, periodStart, selectionUsesPeriod } from './backupOptions';
import { cashSessionsTable, paymentsText, productsTable, salesTables, stockMovementsTable } from './mappers';

describe('opciones del respaldo', () => {
  it('por defecto va todo menos los datos personales', () => {
    const selected = defaultBackupSelection();
    expect(selected).toContain('productos');
    expect(selected).toContain('ventas');
    expect(selected).not.toContain('empleados');
    expect(BACKUP_OPTIONS.find((o) => o.id === 'empleados')?.sensitive).toBe(true);
  });
  it('el período "último año" arranca un año atrás y "todo" no limita', () => {
    expect(periodStart('last_year', new Date(2026, 11, 1))).toBe('2025-12-01');
    expect(periodStart('last_year', new Date(2026, 0, 15))).toBe('2025-01-15');
    expect(periodStart('all')).toBeNull();
  });
  it('el período solo se pide si alguna hoja elegida lo usa', () => {
    expect(selectionUsesPeriod(['productos', 'clientes'])).toBe(false);
    expect(selectionUsesPeriod(['productos', 'ventas'])).toBe(true);
  });
  it('el nombre del archivo no tiene caracteres inválidos y lleva la fecha', () => {
    expect(backupFileName('Ferretería "Norte" S.A. / Sucursal 1', new Date(2026, 11, 5))).toBe('Stockly-respaldo-Ferreteria-Norte-S-A-Sucursal-1-2026-12-05.xlsx');
    expect(backupFileName('***', new Date(2026, 0, 2))).toBe('Stockly-respaldo-empresa-2026-01-02.xlsx');
  });
});

describe('hojas', () => {
  it('productos con costo, categoría y proveedor', () => {
    const table = productsTable(
      [{ id: 'p1', sku: 'A1', name: 'Taladro', barcode: '', unit: 'unidad', selling_price: '1500.50', current_stock: 3, min_stock: 1, is_active: true, category_id: 'c1', supplier_id: null }],
      new Map([['p1', 900]]), new Map([['c1', 'Herramientas']]), new Map()
    );
    expect(table.headers).toContain('Costo');
    expect(table.rows[0]).toEqual(['A1', 'Taladro', null, 'Herramientas', null, 'unidad', 1500.5, 900, 3, 1, 'Activo']);
  });
  it('ventas: una fila por venta y una por línea, con el cliente o consumidor final', () => {
    const t = salesTables([
      { sale_number: 'VTA-00000001', created_at: '2026-11-30T20:00:00Z', status: 'completed', subtotal: 3000, discount: 0, total_amount: 3000,
        payments: [{ method: 'efectivo', amount: 3000 }], notes: null, cancel_reason: null, customer: null,
        sale_items: [{ quantity: 2, unit_price: 1500, subtotal: 3000, description: 'Placer + alfajor', product: null }] },
    ]);
    expect(t.sales.rows[0].slice(0, 4)).toEqual(['VTA-00000001', expect.any(String), 'Completada', 'Consumidor final']);
    expect(t.sales.rows[0][7]).toContain('Efectivo');
    expect(t.items.rows).toEqual([['VTA-00000001', null, 'Placer + alfajor', 2, 1500, 3000]]);
  });
  it('medios de pago en texto y sin romper con datos raros', () => {
    expect(paymentsText([{ method: 'efectivo', amount: 1000 }, { method: 'transferencia', amount: 500 }])).toMatch(/Efectivo.*\+ Transferencia/);
    expect(paymentsText(null)).toBeNull();
    expect(paymentsText([null, 5])).toBeNull();
  });
  it('caja: una sesión abierta no muestra totales de cierre', () => {
    const t = cashSessionsTable([{ opened_at: '2026-11-30T12:00:00Z', closed_at: null, status: 'open', opening_amount: 5000, cash_sales_amount: 0, cash_refunds_amount: 0, cash_in_amount: 0, cash_out_amount: 0, expected_amount: 0, counted_amount: null, difference_amount: null, closing_notes: null }]);
    expect(t.rows[0][2]).toBe('Abierta');
    expect(t.rows[0].slice(4)).toEqual([null, null, null, null, null, null, null, null]);
  });
  it('movimientos de stock con motivo en español', () => {
    const t = stockMovementsTable([{ created_at: '2026-11-30T12:00:00Z', direction: 'decrease', reason: 'sale', quantity: 2, previous_stock: 10, new_stock: 8, reference_doc: 'VTA-1', notes: null, lot_code: null, product: { name: 'Placer', sku: 'PLA' }, warehouse: null }]);
    expect(t.rows[0].slice(3, 9)).toEqual(['Salida', 'Venta', 2, 10, 8, null]);
  });
});

describe('archivo de Excel', () => {
  it('se arma con varias hojas, cada una con su nombre', async () => {
    const blob = await buildWorkbook([
      { name: 'Productos', table: { headers: ['SKU'], rows: [['A1']] } },
      { name: 'Clientes', table: { headers: ['Cliente'], rows: [['Marta'], ['Juan']] } },
    ]);
    expect(blob.size).toBeGreaterThan(500);
    const { readSheet } = await import('read-excel-file/universal');
    expect(await readSheet(blob, 'Productos')).toEqual([['SKU'], ['A1']]);
    expect(await readSheet(blob, 'Clientes')).toEqual([['Cliente'], ['Marta'], ['Juan']]);
  });
});
