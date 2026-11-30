import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errorMessages';
import type { RouteId } from '@/types';
import { parseHiddenRoutes, serializeHiddenRoutes } from '../schemas';
import { parseMenuOrder } from '../menuOrder';

/** Módulos que la persona ocultó de su menú. Sin fila guardada: ninguno (todo visible). */
export async function fetchHiddenRoutes(userId: string): Promise<RouteId[]> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('hidden_routes')
    .eq('user_id', userId)
    .maybeSingle();
  // PGRST205: la tabla todavía no existe en el servidor (falta aplicar la migración)
  if (error?.code === 'PGRST205') throw new Error('Esta opción todavía no está activada en el servidor.');
  if (error) throw new Error(toUserMessage(error, 'No se pudieron cargar tus preferencias.'));
  return parseHiddenRoutes(data?.hidden_routes);
}

export type SavePreferencesResult = { ok: true } | { ok: false; message: string };

export async function saveHiddenRoutes(userId: string, hidden: readonly RouteId[]): Promise<SavePreferencesResult> {
  try {
    const { error } = await supabase
      .from('user_preferences')
      .upsert({ user_id: userId, hidden_routes: serializeHiddenRoutes(hidden) }, { onConflict: 'user_id' });
    if (error) return { ok: false, message: toUserMessage(error, 'No se pudieron guardar tus preferencias.') };
    return { ok: true };
  } catch {
    return { ok: false, message: 'No se pudieron guardar tus preferencias. Intentá de nuevo.' };
  }
}

/** Orden del menú que eligió la persona (grupos y módulos). Sin fila guardada: el orden original. */
export async function fetchMenuOrder(userId: string): Promise<string[]> {
  const { data, error } = await supabase
    .from('user_preferences')
    .select('menu_order')
    .eq('user_id', userId)
    .maybeSingle();
  if (error?.code === 'PGRST205' || error?.code === '42703') throw new Error('Esta opción todavía no está activada en el servidor.');
  if (error) throw new Error(toUserMessage(error, 'No se pudieron cargar tus preferencias.'));
  return parseMenuOrder(data?.menu_order);
}

export async function saveMenuOrder(userId: string, order: readonly string[]): Promise<SavePreferencesResult> {
  try {
    const { error } = await supabase
      .from('user_preferences')
      .upsert({ user_id: userId, menu_order: [...order] }, { onConflict: 'user_id' });
    if (error) return { ok: false, message: toUserMessage(error, 'No se pudo guardar el orden del menú.') };
    return { ok: true };
  } catch {
    return { ok: false, message: 'No se pudo guardar el orden del menú. Intentá de nuevo.' };
  }
}
