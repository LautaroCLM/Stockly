export const MACHINE_TYPES = [
  'retroexcavadora', 'excavadora', 'pala_cargadora', 'camion', 'atmosferico',
  'motoniveladora', 'topadora', 'compactadora', 'grua', 'vehiculo', 'herramienta', 'otro',
] as const;
export type MachineType = (typeof MACHINE_TYPES)[number];

export const MACHINE_TYPE_LABELS: Record<MachineType, string> = {
  retroexcavadora: 'Retroexcavadora',
  excavadora: 'Excavadora',
  pala_cargadora: 'Pala cargadora',
  camion: 'Camión',
  atmosferico: 'Atmosférico',
  motoniveladora: 'Motoniveladora',
  topadora: 'Topadora',
  compactadora: 'Compactadora',
  grua: 'Grúa',
  vehiculo: 'Vehículo',
  herramienta: 'Herramienta / equipo',
  otro: 'Otro',
};

export const MACHINE_STATUSES = ['active', 'in_repair', 'inactive'] as const;
export type MachineStatus = (typeof MACHINE_STATUSES)[number];

export const MACHINE_STATUS_LABELS: Record<MachineStatus, string> = {
  active: 'Operativa',
  in_repair: 'En reparación',
  inactive: 'Inactiva',
};

export interface Machine {
  id: string;
  name: string;
  type: MachineType;
  identifier: string | null;
  brand: string | null;
  model: string | null;
  year: number | null;
  status: MachineStatus;
  notes: string | null;
}

export interface MachineInput {
  machineId: string | null;
  name: string;
  type: MachineType;
  identifier: string;
  brand: string;
  model: string;
  year: string;
  status: MachineStatus;
  notes: string;
}

/** Lo gastado en una máquina durante un período. */
export interface MachineCost {
  machineId: string;
  name: string;
  type: MachineType;
  status: MachineStatus;
  expensesCount: number;
  fuelTotal: number;
  maintenanceTotal: number;
  otherTotal: number;
  total: number;
}

export type MachineActionResult = { ok: true } | { ok: false; message: string; uncertain?: boolean };

/** Trabajo realizado con una máquina: horas x precio por hora = total generado. */
export interface MachineJob {
  id: string;
  machineId: string;
  machineName: string;
  date: string;
  customerName: string | null;
  operatorName: string | null;
  startTime: string | null;
  endTime: string | null;
  hours: number;
  pricePerHour: number;
  total: number;
  notes: string | null;
}

/** Valores del formulario de trabajo, tal como los escribe el usuario. */
export interface MachineJobInput {
  machineId: string;
  date: string;
  customerName: string;
  operatorName: string;
  startTime: string;
  endTime: string;
  hours: string;
  pricePerHour: string;
  notes: string;
}

export const MACHINE_EXPENSE_KINDS = ['combustible', 'mantenimiento'] as const;
export type MachineExpenseKind = (typeof MACHINE_EXPENSE_KINDS)[number];

export const MAINTENANCE_KINDS = ['service', 'reparacion', 'repuesto', 'otro'] as const;
export type MaintenanceKind = (typeof MAINTENANCE_KINDS)[number];

export const MAINTENANCE_KIND_LABELS: Record<MaintenanceKind, string> = {
  service: 'Service',
  reparacion: 'Reparación',
  repuesto: 'Repuesto',
  otro: 'Otro',
};

/** Carga de combustible o mantenimiento (se guarda como gasto de la máquina). */
export interface MachineExpense {
  expenseId: string;
  machineId: string;
  machineName: string;
  date: string;
  description: string;
  amount: number;
  paymentMethod: string;
  liters: number | null;
  hourMeter: number | null;
  maintenanceKind: MaintenanceKind | null;
}

export interface MachineExpenseInput {
  kind: MachineExpenseKind;
  machineId: string;
  date: string;
  description: string;
  amount: string;
  paymentMethod: 'efectivo' | 'transferencia' | 'tarjeta' | 'cheque' | 'otro';
  payFromCash: boolean;
  liters: string;
  hourMeter: string;
  maintenanceKind: MaintenanceKind;
}

/** Números de una máquina en un período: trabajos, gastos y litros. */
export interface MachineStats {
  machineId: string;
  name: string;
  type: MachineType;
  status: MachineStatus;
  jobsCount: number;
  hours: number;
  income: number;
  fuel: number;
  liters: number;
  maintenance: number;
  other: number;
  expenses: number;
}
