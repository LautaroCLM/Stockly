export type BackupOptionId =
  | 'productos' | 'proveedores' | 'clientes' | 'ventas' | 'compras' | 'gastos' | 'cobros' | 'caja' | 'movimientos' | 'empleados';

export type BackupPeriod = 'all' | 'last_year';

export interface BackupOption {
  id: BackupOptionId;
  label: string;
  /** Qué hojas del Excel genera. */
  hint: string;
  defaultOn: boolean;
  /** Datos personales: no se incluye salvo que se marque. */
  sensitive?: boolean;
  /** Admite el filtro de período (los demás se bajan completos). */
  usesPeriod?: boolean;
}

export const BACKUP_OPTIONS: readonly BackupOption[] = [
  { id: 'productos', label: 'Productos', hint: 'Productos con stock y costos, y Categorías', defaultOn: true },
  { id: 'proveedores', label: 'Proveedores', hint: 'Datos de contacto', defaultOn: true },
  { id: 'clientes', label: 'Clientes', hint: 'Datos y condición de IVA', defaultOn: true },
  { id: 'ventas', label: 'Ventas', hint: 'Ventas y Detalle de ventas', defaultOn: true, usesPeriod: true },
  { id: 'compras', label: 'Compras', hint: 'Compras y Detalle de compras', defaultOn: true, usesPeriod: true },
  { id: 'gastos', label: 'Gastos', hint: 'Gastos registrados', defaultOn: true, usesPeriod: true },
  { id: 'cobros', label: 'Cobros y pagos', hint: 'Cobros de clientes y pagos a proveedores', defaultOn: true, usesPeriod: true },
  { id: 'caja', label: 'Cierres de caja', hint: 'Cada turno de caja', defaultOn: true, usesPeriod: true },
  { id: 'movimientos', label: 'Movimientos de stock', hint: 'Cada entrada y salida de stock', defaultOn: true, usesPeriod: true },
  { id: 'empleados', label: 'Empleados', hint: 'Incluye datos personales (documento, teléfono)', defaultOn: false, sensitive: true },
];

export const defaultBackupSelection = (): BackupOptionId[] => BACKUP_OPTIONS.filter((o) => o.defaultOn).map((o) => o.id);

/** Primer día incluido: un año atrás (AAAA-MM-DD). Con "todo" no hay límite. */
export function periodStart(period: BackupPeriod, now: Date = new Date()): string | null {
  if (period === 'all') return null;
  const start = new Date(now.getFullYear() - 1, now.getMonth(), now.getDate());
  const y = start.getFullYear();
  const m = String(start.getMonth() + 1).padStart(2, '0');
  const d = String(start.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** Nombre del archivo: sin caracteres que Windows no acepta, y con la fecha. */
export function backupFileName(companyName: string, now: Date = new Date()): string {
  const safe = companyName.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'empresa';
  const date = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;
  return `Stockly-respaldo-${safe}-${date}.xlsx`;
}

/** El período solo importa si hay alguna hoja que lo use entre las elegidas. */
export const selectionUsesPeriod = (selected: readonly BackupOptionId[]): boolean =>
  BACKUP_OPTIONS.some((o) => o.usesPeriod && selected.includes(o.id));
