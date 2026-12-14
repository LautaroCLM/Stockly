import { supabase } from '@/lib/supabase';
import { fromHundredths, parseHundredths } from '@/lib/decimal';
import { isNetworkOrUncertainError } from '@/lib/errorMessages';
import { SERVICE_PAYMENT_METHODS } from '../types';
import type {
  ServiceActionResult, ServiceKind, ServiceOrder, ServiceOrderInput, ServicePayment, ServicePaymentInput, ServicePaymentMethod,
} from '../types';

const UNCERTAIN_MESSAGE =
  'No pudimos confirmar si se guardó por un problema de conexión. Revisá la lista antes de reintentar para no duplicarlo.';

const cleanMessage = (message: string) => message.replace(/^(P0001|error):\s*/i, '').trim();
const num = (value: unknown): number => Number(value ?? 0);
const money = (text: string): number => fromHundredths(parseHundredths(text) ?? 0);
const asMethod = (v: string): ServicePaymentMethod =>
  (SERVICE_PAYMENT_METHODS as readonly string[]).includes(v) ? (v as ServicePaymentMethod) : 'efectivo';

async function runAction(
  call: () => PromiseLike<{ data: unknown; error: { message: string } | null }>,
  fallback: string
): Promise<ServiceActionResult & { data?: unknown }> {
  try {
    const { data, error } = await call();
    if (!error) return { ok: true, data };
    if (isNetworkOrUncertainError(error.message)) return { ok: false, message: UNCERTAIN_MESSAGE, uncertain: true };
    return { ok: false, message: cleanMessage(error.message) };
  } catch (err) {
    if (isNetworkOrUncertainError(err instanceof Error ? err.message : '')) return { ok: false, message: UNCERTAIN_MESSAGE, uncertain: true };
    return { ok: false, message: fallback };
  }
}

/** Órdenes vigentes de un tipo (las anuladas no se muestran), de la más nueva a la más vieja. */
export async function fetchServiceOrders(companyId: string, kind: ServiceKind): Promise<ServiceOrder[]> {
  const { data, error } = await supabase
    .from('service_orders')
    .select('id, kind, order_number, order_date, client_name, client_phone, address, description, expedient_number, purchase_order, total, paid_total, due_date, notes')
    .eq('company_id', companyId)
    .eq('kind', kind)
    .eq('status', 'active')
    .order('order_number', { ascending: false })
    .limit(2000);
  if (error) throw new Error('No se pudieron cargar los registros.');
  return (data ?? []).map((o) => ({
    id: o.id, kind: o.kind === 'municipio' ? 'municipio' : 'atmosferico', number: num(o.order_number), date: o.order_date,
    clientName: o.client_name, clientPhone: o.client_phone, address: o.address, description: o.description,
    expedientNumber: o.expedient_number, purchaseOrder: o.purchase_order, total: num(o.total), paidTotal: num(o.paid_total),
    dueDate: o.due_date, notes: o.notes,
  }));
}

/** Cobros vigentes de una orden. */
export async function fetchServicePayments(companyId: string, orderId: string): Promise<ServicePayment[]> {
  const { data, error } = await supabase
    .from('service_order_payments')
    .select('id, order_id, payment_date, amount, payment_method, cash_movement_id, notes')
    .eq('company_id', companyId)
    .eq('order_id', orderId)
    .eq('status', 'active')
    .order('payment_date', { ascending: false })
    .order('created_at', { ascending: false });
  if (error) throw new Error('No se pudieron cargar los cobros.');
  return (data ?? []).map((p) => ({
    id: p.id, orderId: p.order_id, date: p.payment_date, amount: num(p.amount), method: asMethod(p.payment_method),
    inCash: p.cash_movement_id !== null, notes: p.notes,
  }));
}

export function saveServiceOrder(companyId: string, input: ServiceOrderInput): Promise<ServiceActionResult> {
  return runAction(
    () => supabase.rpc('upsert_service_order', {
      p_company_id: companyId,
      p_order_id: input.orderId as string,
      p_kind: input.kind,
      p_order_date: input.date,
      p_client_name: input.clientName,
      p_client_phone: input.clientPhone,
      p_address: input.address,
      p_description: input.description,
      p_expedient_number: input.expedientNumber,
      p_purchase_order: input.purchaseOrder,
      p_total: money(input.total),
      p_due_date: (input.dueDate || null) as string,
      p_notes: input.notes,
    }),
    'No se pudo guardar. Intentá de nuevo.'
  );
}

export function voidServiceOrder(companyId: string, orderId: string, reason: string): Promise<ServiceActionResult> {
  return runAction(() => supabase.rpc('void_service_order', { p_company_id: companyId, p_order_id: orderId, p_reason: reason }),
    'No se pudo anular. Intentá de nuevo.');
}

export async function registerServicePayment(companyId: string, orderId: string, input: ServicePaymentInput): Promise<ServiceActionResult> {
  const result = await runAction(
    () => supabase.rpc('register_service_payment', {
      p_company_id: companyId, p_order_id: orderId, p_payment_date: input.date, p_amount: money(input.amount),
      p_payment_method: input.method, p_notes: input.notes,
    }),
    'No se pudo registrar el cobro. Intentá de nuevo.'
  );
  if (!result.ok) return result;
  const data = (result.data ?? {}) as { cash_registered?: unknown };
  return { ok: true, cashRegistered: data.cash_registered === true };
}

export function voidServicePayment(companyId: string, paymentId: string, reason: string): Promise<ServiceActionResult> {
  return runAction(() => supabase.rpc('void_service_payment', { p_company_id: companyId, p_payment_id: paymentId, p_reason: reason }),
    'No se pudo anular el cobro. Intentá de nuevo.');
}
