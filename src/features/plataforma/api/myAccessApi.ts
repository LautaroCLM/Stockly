import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errorMessages';
import type { BlockedCompany, MyPlatformAccess } from '../types';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseBlocked(value: unknown): BlockedCompany[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item): BlockedCompany[] => {
    if (!isRecord(item) || typeof item.id !== 'string' || typeof item.name !== 'string') return [];
    const state = item.state === 'suspended' ? 'suspended' : 'unpaid';
    return [{ id: item.id, name: item.name, state }];
  });
}

/** Valida la respuesta de get_my_platform_access (JSON libre) antes de usarla. */
export function parseMyPlatformAccess(value: unknown): MyPlatformAccess {
  if (!isRecord(value)) throw new Error('Respuesta inválida del estado de la cuenta.');
  return {
    isPlatformAdmin: value.is_platform_admin === true,
    userSuspended: value.user_suspended === true,
    blockedCompanies: parseBlocked(value.blocked_companies),
  };
}

/** Estado de plataforma de quien usa la app: suspensión propia y empresas bloqueadas. */
export async function fetchMyPlatformAccess(): Promise<MyPlatformAccess> {
  const { data, error } = await supabase.rpc('get_my_platform_access');
  if (error) throw new Error(toUserMessage(error, 'No se pudo verificar el estado de la cuenta.'));
  return parseMyPlatformAccess(data);
}
