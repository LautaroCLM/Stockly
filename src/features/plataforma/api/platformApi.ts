import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errorMessages';
import { periodToDate } from '../access';
import type {
  AccessState, BillingMode, PaymentInput, PlatformCompany, PlatformMember, PlatformPayment, PlatformUser,
} from '../types';

/**
 * Operaciones del panel de plataforma. Todas son RPC SECURITY DEFINER que verifican al
 * super-admin en la base: si quien llama no lo es, la base rechaza la operación.
 */

function fail(error: unknown, fallback: string): never {
  throw new Error(toUserMessage(error, fallback));
}

const asBillingMode = (value: string): BillingMode => (value === 'monthly' ? 'monthly' : 'exempt');
const asAccessState = (value: string): AccessState =>
  value === 'suspended' || value === 'unpaid' ? value : 'active';

export async function fetchPlatformCompanies(): Promise<PlatformCompany[]> {
  const { data, error } = await supabase.rpc('platform_list_companies');
  if (error) fail(error, 'No se pudieron cargar las empresas.');
  return (data ?? []).map((row) => ({
    id: row.company_id,
    name: row.name,
    taxId: row.tax_id,
    isActive: row.is_active,
    createdAt: row.created_at,
    ownerEmail: row.owner_email,
    memberCount: row.member_count,
    suspendedAt: row.suspended_at,
    suspendReason: row.suspend_reason,
    billingMode: asBillingMode(row.billing_mode),
    billingSince: row.billing_since,
    graceDays: row.grace_days,
    lastPaidPeriod: row.last_paid_period,
    lastPaidOn: row.last_paid_on,
    accessState: asAccessState(row.access_state),
    accessUntil: row.access_until,
  }));
}

export async function fetchPlatformMembers(): Promise<PlatformMember[]> {
  const { data, error } = await supabase.rpc('platform_list_members');
  if (error) fail(error, 'No se pudieron cargar los miembros.');
  return (data ?? []).map((row) => ({
    companyId: row.company_id,
    userId: row.user_id,
    role: row.role === 'master_admin' ? 'master_admin' : 'employee',
    isActive: row.is_active,
    joinedAt: row.joined_at,
  }));
}

export async function fetchPlatformUsers(): Promise<PlatformUser[]> {
  const { data, error } = await supabase.rpc('platform_list_users');
  if (error) fail(error, 'No se pudieron cargar los usuarios.');
  return (data ?? []).map((row) => ({
    id: row.user_id,
    email: row.email,
    fullName: row.full_name,
    createdAt: row.created_at,
    lastSignInAt: row.last_sign_in_at,
    suspendedAt: row.suspended_at,
    suspendReason: row.suspend_reason,
    isPlatformAdmin: row.is_platform_admin,
  }));
}

export async function fetchPlatformPayments(companyId: string): Promise<PlatformPayment[]> {
  const { data, error } = await supabase.rpc('platform_list_payments', { p_company_id: companyId });
  if (error) fail(error, 'No se pudieron cargar los pagos.');
  return (data ?? []).map((row) => ({
    id: row.id,
    period: row.period,
    paidOn: row.paid_on,
    amount: row.amount,
    notes: row.notes,
    createdAt: row.created_at,
  }));
}

export async function setCompanySuspended(companyId: string, suspended: boolean, reason: string): Promise<void> {
  const { error } = await supabase.rpc('platform_set_company_suspended', {
    p_company_id: companyId, p_suspended: suspended, p_reason: reason,
  });
  if (error) fail(error, 'No se pudo cambiar el estado de la empresa.');
}

export async function setUserSuspended(userId: string, suspended: boolean, reason: string): Promise<void> {
  const { error } = await supabase.rpc('platform_set_user_suspended', {
    p_user_id: userId, p_suspended: suspended, p_reason: reason,
  });
  if (error) fail(error, 'No se pudo cambiar el estado del usuario.');
}

export async function setCompanyBilling(companyId: string, mode: BillingMode, graceDays: number): Promise<void> {
  const { error } = await supabase.rpc('platform_set_billing', {
    p_company_id: companyId, p_billing_mode: mode, p_grace_days: graceDays,
  });
  if (error) fail(error, 'No se pudo cambiar la mensualidad.');
}

export async function recordPayment(input: PaymentInput): Promise<void> {
  const { error } = await supabase.rpc('platform_record_payment', {
    p_company_id: input.companyId,
    p_period: periodToDate(input.period),
    p_paid_on: input.paidOn,
    p_amount: input.amount ?? undefined,
    p_notes: input.notes,
  });
  if (error) fail(error, 'No se pudo registrar el pago.');
}

export async function deletePayment(paymentId: string): Promise<void> {
  const { error } = await supabase.rpc('platform_delete_payment', { p_payment_id: paymentId });
  if (error) fail(error, 'No se pudo borrar el pago.');
}
