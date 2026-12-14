import { supabase } from '@/lib/supabase';
import { parseHundredths, fromHundredths } from '@/lib/decimal';
import { isNetworkOrUncertainError, toUserMessage } from '@/lib/errorMessages';
import { parseHourMeter } from '../machineExpenseForm';
import { MACHINE_STATUSES, MACHINE_TYPES, MAINTENANCE_KINDS } from '../types';
import type {
  MachineActionResult, MachineExpense, MachineExpenseInput, MachineExpenseKind, MachineJob, MachineJobInput,
  MachineStats, MachineStatus, MachineType, MaintenanceKind,
} from '../types';

const UNCERTAIN_MESSAGE =
  'No pudimos confirmar si se guardó por un problema de conexión. Revisá la lista antes de reintentar para no duplicarlo.';

const cleanMessage = (message: string) => message.replace(/^(P0001|error):\s*/i, '').trim();
const num = (value: unknown): number => Number(value ?? 0);
const optNum = (value: unknown): number | null => (value === null || value === undefined ? null : Number(value));
const asType = (v: string): MachineType => ((MACHINE_TYPES as readonly string[]).includes(v) ? (v as MachineType) : 'otro');
const asStatus = (v: string): MachineStatus => ((MACHINE_STATUSES as readonly string[]).includes(v) ? (v as MachineStatus) : 'active');
const asMaintenance = (v: string | null): MaintenanceKind | null =>
  v !== null && (MAINTENANCE_KINDS as readonly string[]).includes(v) ? (v as MaintenanceKind) : null;
const money = (text: string): number => fromHundredths(parseHundredths(text) ?? 0);
const hhmm = (value: string | null): string | null => (value ? value.slice(0, 5) : null);

/** Ejecuta un RPC de alta y traduce el error a un resultado para la pantalla. */
async function runAction(call: () => PromiseLike<{ error: { message: string } | null }>, fallback: string): Promise<MachineActionResult> {
  try {
    const { error } = await call();
    if (!error) return { ok: true };
    if (isNetworkOrUncertainError(error.message)) return { ok: false, message: UNCERTAIN_MESSAGE, uncertain: true };
    return { ok: false, message: cleanMessage(error.message) };
  } catch (err) {
    if (isNetworkOrUncertainError(err instanceof Error ? err.message : '')) return { ok: false, message: UNCERTAIN_MESSAGE, uncertain: true };
    return { ok: false, message: fallback };
  }
}

export async function fetchMachineJobs(companyId: string, from: string, to: string): Promise<MachineJob[]> {
  const { data, error } = await supabase
    .from('machine_jobs')
    .select('id, machine_id, job_date, customer_name, operator_name, start_time, end_time, hours, price_per_hour, total, notes, machine:machines(name)')
    .eq('company_id', companyId)
    .eq('status', 'active')
    .gte('job_date', from)
    .lte('job_date', to)
    .order('job_date', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(500);
  if (error) throw new Error('No se pudieron cargar los trabajos.');
  return (data ?? []).map((j) => ({
    id: j.id, machineId: j.machine_id, machineName: j.machine?.name ?? '—', date: j.job_date,
    customerName: j.customer_name, operatorName: j.operator_name, startTime: hhmm(j.start_time), endTime: hhmm(j.end_time),
    hours: num(j.hours), pricePerHour: num(j.price_per_hour), total: num(j.total), notes: j.notes,
  }));
}

export function createMachineJob(companyId: string, input: MachineJobInput): Promise<MachineActionResult> {
  const hasTimes = input.startTime.trim() !== '' && input.endTime.trim() !== '';
  return runAction(
    () => supabase.rpc('create_machine_job', {
      p_company_id: companyId,
      p_machine_id: input.machineId,
      p_job_date: input.date,
      p_customer_name: input.customerName.trim(),
      p_operator_name: input.operatorName.trim(),
      p_start_time: (hasTimes ? input.startTime : null) as string,
      p_end_time: (hasTimes ? input.endTime : null) as string,
      p_hours: money(input.hours),
      p_price_per_hour: money(input.pricePerHour),
      p_notes: input.notes.trim(),
    }),
    'No se pudo guardar el trabajo. Intentá de nuevo.'
  );
}

export function voidMachineJob(companyId: string, jobId: string, reason: string): Promise<MachineActionResult> {
  return runAction(
    () => supabase.rpc('void_machine_job', { p_company_id: companyId, p_job_id: jobId, p_reason: reason.trim() }),
    'No se pudo anular el trabajo. Intentá de nuevo.'
  );
}

export async function fetchMachineExpenses(companyId: string, kind: MachineExpenseKind, from: string, to: string): Promise<MachineExpense[]> {
  const { data, error } = await supabase.rpc('list_machine_expenses', { p_company_id: companyId, p_kind: kind, p_from: from, p_to: to });
  if (error) throw new Error(toUserMessage(error, 'No se pudieron cargar las cargas.'));
  return (data ?? []).map((r) => ({
    expenseId: r.expense_id, machineId: r.machine_id, machineName: r.machine_name, date: r.expense_date,
    description: r.description, amount: num(r.amount), paymentMethod: r.payment_method,
    liters: optNum(r.liters), hourMeter: optNum(r.hour_meter), maintenanceKind: asMaintenance(r.maintenance_kind),
  }));
}

export function registerMachineExpense(companyId: string, input: MachineExpenseInput): Promise<MachineActionResult> {
  const isFuel = input.kind === 'combustible';
  return runAction(
    () => supabase.rpc('register_machine_expense', {
      p_company_id: companyId,
      p_machine_id: input.machineId,
      p_kind: input.kind,
      p_expense_date: input.date,
      p_description: input.description.trim(),
      p_amount: money(input.amount),
      p_payment_method: input.paymentMethod,
      p_pay_from_cash: input.payFromCash,
      p_liters: (isFuel ? money(input.liters) : null) as number,
      p_hour_meter: parseHourMeter(input.hourMeter) as number,
      p_maintenance_kind: (isFuel ? null : input.maintenanceKind) as string,
    }),
    'No se pudo guardar la carga. Intentá de nuevo.'
  );
}

export async function fetchMachineStats(companyId: string, from: string, to: string): Promise<MachineStats[]> {
  const { data, error } = await supabase.rpc('machine_stats', { p_company_id: companyId, p_from: from, p_to: to });
  if (error) throw new Error(toUserMessage(error, 'No se pudieron calcular las estadísticas.'));
  return (data ?? []).map((r) => ({
    machineId: r.machine_id, name: r.machine_name, type: asType(r.machine_type), status: asStatus(r.status),
    jobsCount: num(r.jobs_count), hours: num(r.hours_total), income: num(r.income_total), fuel: num(r.fuel_total),
    liters: num(r.fuel_liters), maintenance: num(r.maintenance_total), other: num(r.other_total), expenses: num(r.expenses_total),
  }));
}
