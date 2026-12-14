import { parseHundredths } from '@/lib/decimal';
import type { MachineExpenseInput, MachineExpenseKind } from './types';

const HOUR_METER = /^\d{1,7}(?:[.,]\d)?$/;

export function emptyMachineExpense(kind: MachineExpenseKind, date: string): MachineExpenseInput {
  return {
    kind, machineId: '', date, description: '', amount: '', paymentMethod: 'efectivo', payFromCash: false,
    liters: '', hourMeter: '', maintenanceKind: 'service',
  };
}

/** Horómetro como número (un decimal), o null si está vacío o no es válido. */
export function parseHourMeter(value: string): number | null {
  const clean = value.trim();
  if (!HOUR_METER.test(clean)) return null;
  return Number(clean.replace(',', '.'));
}

/** Precio por litro, para mostrarlo al cargar combustible; null si falta algún dato. */
export function pricePerLiter(amount: string, liters: string): number | null {
  const cents = parseHundredths(amount);
  const lit = parseHundredths(liters);
  if (cents === null || lit === null || cents <= 0 || lit <= 0) return null;
  return Math.round((cents * 100) / lit) / 100;
}

/** Valida la carga antes de guardarla. Devuelve el mensaje de error o null. */
export function validateMachineExpense(input: MachineExpenseInput, today: string): string | null {
  if (!input.machineId) return 'Elegí la máquina.';
  if (!input.date) return 'Indicá la fecha.';
  if (input.date > today) return 'La fecha no puede ser futura.';
  const amount = parseHundredths(input.amount);
  if (amount === null || amount <= 0) return 'Indicá el importe (mayor a 0, hasta dos decimales).';
  if (input.kind === 'combustible') {
    const liters = parseHundredths(input.liters);
    if (liters === null || liters <= 0) return 'Indicá los litros cargados.';
  }
  if (input.hourMeter.trim() !== '' && parseHourMeter(input.hourMeter) === null) return 'El horómetro no es válido (hasta un decimal).';
  if (input.payFromCash && input.paymentMethod !== 'efectivo') return 'Solo un pago en efectivo puede salir de la caja.';
  if (input.description.length > 300) return 'La descripción admite hasta 300 caracteres.';
  return null;
}
