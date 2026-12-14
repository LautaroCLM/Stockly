import { describe, expect, it } from 'vitest';
import { fuelCostPerHour, hoursBetween, hoursToText, machineMargin, machineResult, previewJobTotal, sumStats, validateJob } from './jobMath';
import { parseHourMeter, pricePerLiter, validateMachineExpense, emptyMachineExpense } from './machineExpenseForm';
import type { MachineJobInput, MachineStats } from './types';

const job = (over: Partial<MachineJobInput> = {}): MachineJobInput => ({
  machineId: 'm1', date: '2026-12-10', customerName: '', operatorName: '', startTime: '', endTime: '',
  hours: '4,5', pricePerHour: '15000', notes: '', ...over,
});

const stats = (over: Partial<MachineStats> = {}): MachineStats => ({
  machineId: 'm1', name: 'Retro', type: 'retroexcavadora', status: 'active', jobsCount: 1, hours: 4.5,
  income: 67500, fuel: 50000, liters: 40, maintenance: 20000, other: 0, expenses: 70000, ...over,
});

describe('hoursBetween', () => {
  it('calcula las horas en centésimas', () => {
    expect(hoursBetween('08:00', '12:30')).toBe(450);
    expect(hoursBetween('08:00', '08:20')).toBe(33);
  });
  it('un trabajo que pasa la medianoche suma el día', () => {
    expect(hoursBetween('22:00', '02:00')).toBe(400);
  });
  it('null si falta una hora o son iguales', () => {
    expect(hoursBetween('', '10:00')).toBeNull();
    expect(hoursBetween('10:00', '10:00')).toBeNull();
  });
  it('hoursToText usa coma decimal', () => {
    expect(hoursToText(450)).toBe('4,5');
    expect(hoursToText(800)).toBe('8');
  });
});

describe('previewJobTotal', () => {
  it('multiplica horas por precio sin errores de coma flotante', () => {
    expect(previewJobTotal({ hours: '4,5', pricePerHour: '15000' })).toBe(67500);
    expect(previewJobTotal({ hours: '0,1', pricePerHour: '0,3' })).toBe(0.03);
  });
  it('sin precio el total es 0; sin horas no hay total', () => {
    expect(previewJobTotal({ hours: '2', pricePerHour: '' })).toBe(0);
    expect(previewJobTotal({ hours: '', pricePerHour: '100' })).toBeNull();
  });
});

describe('validateJob', () => {
  const today = '2026-12-14';
  it('acepta un trabajo completo', () => expect(validateJob(job(), today)).toBeNull());
  it('pide máquina, horas y fecha no futura', () => {
    expect(validateJob(job({ machineId: '' }), today)).toMatch(/máquina/);
    expect(validateJob(job({ hours: '0' }), today)).toMatch(/horas/);
    expect(validateJob(job({ date: '2026-12-15' }), today)).toMatch(/futura/);
  });
  it('inicio y fin van juntos y no más de 24 horas', () => {
    expect(validateJob(job({ startTime: '08:00' }), today)).toMatch(/inicio y la de fin/);
    expect(validateJob(job({ hours: '24,5' }), today)).toMatch(/24 horas/);
  });
});

describe('rentabilidad', () => {
  it('resultado = generado - gastado', () => expect(machineResult(stats())).toBe(-2500));
  it('margen sobre lo generado; null sin ingresos', () => {
    expect(machineMargin(stats({ income: 100000, expenses: 25000 }))).toBe(75);
    expect(machineMargin(stats({ income: 0 }))).toBeNull();
  });
  it('combustible por hora', () => {
    expect(fuelCostPerHour(stats({ fuel: 10000, hours: 4 }))).toBe(2500);
    expect(fuelCostPerHour(stats({ hours: 0 }))).toBeNull();
  });
  it('sumStats suma exacto', () => {
    const total = sumStats([stats({ income: 0.1 }), stats({ income: 0.2 })]);
    expect(total.income).toBe(0.3);
    expect(total.jobsCount).toBe(2);
  });
});

describe('carga de combustible y mantenimiento', () => {
  const today = '2026-12-14';
  const fuel = { ...emptyMachineExpense('combustible', today), machineId: 'm1', amount: '50000', liters: '40' };
  it('acepta combustible con litros', () => expect(validateMachineExpense(fuel, today)).toBeNull());
  it('el combustible pide litros', () => expect(validateMachineExpense({ ...fuel, liters: '' }, today)).toMatch(/litros/));
  it('solo el efectivo sale de la caja', () => {
    expect(validateMachineExpense({ ...fuel, payFromCash: true, paymentMethod: 'transferencia' }, today)).toMatch(/efectivo/);
  });
  it('precio por litro y horómetro', () => {
    expect(pricePerLiter('50000', '40')).toBe(1250);
    expect(parseHourMeter('1250,5')).toBe(1250.5);
    expect(parseHourMeter('12,55')).toBeNull();
  });
});
