import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errorMessages';
import { parseShortcuts } from '../shortcutsLogic';

export type SaveShortcutsResult = { ok: true } | { ok: false; message: string };

/** Accesos rápidos que eligió la persona. Sin fila guardada: vacío (se usan los del tipo de negocio). */
export async function fetchShortcuts(userId: string): Promise<string[]> {
  const { data, error } = await supabase.from('user_preferences').select('shortcuts').eq('user_id', userId).maybeSingle();
  if (error?.code === 'PGRST205' || error?.code === '42703') throw new Error('Esta opción todavía no está activada en el servidor.');
  if (error) throw new Error(toUserMessage(error, 'No se pudieron cargar tus accesos rápidos.'));
  return parseShortcuts(data?.shortcuts);
}

export async function saveShortcuts(userId: string, shortcuts: readonly string[]): Promise<SaveShortcutsResult> {
  try {
    const { error } = await supabase.from('user_preferences').upsert({ user_id: userId, shortcuts: [...shortcuts] }, { onConflict: 'user_id' });
    if (error) return { ok: false, message: toUserMessage(error, 'No se pudieron guardar tus accesos rápidos.') };
    return { ok: true };
  } catch {
    return { ok: false, message: 'No se pudieron guardar tus accesos rápidos. Intentá de nuevo.' };
  }
}
