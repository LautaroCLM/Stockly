import { supabase } from '@/lib/supabase';

export type ClearMode = 'deactivate' | 'reactivate' | 'delete';

export interface ClearBatch {
  deleted: number;
  deactivated: number;
  reactivated: number;
  remaining: number;
}

export interface ClearTotals {
  deleted: number;
  deactivated: number;
  reactivated: number;
}

const num = (value: unknown): number => Number(value ?? 0);

/** Una tanda: la base procesa hasta 500 productos y avisa cuántos quedan. */
export async function clearInventoryBatch(companyId: string, mode: ClearMode, confirmName: string): Promise<ClearBatch> {
  const { data, error } = await supabase.rpc('clear_inventory', { p_company_id: companyId, p_mode: mode, p_confirm_name: confirmName });
  if (error) throw new Error(error.message.replace(/^(P0001|error):\s*/i, '').trim());
  const payload = (data ?? {}) as Record<string, unknown>;
  return { deleted: num(payload.deleted), deactivated: num(payload.deactivated), reactivated: num(payload.reactivated), remaining: num(payload.remaining) };
}

/**
 * Repite las tandas hasta que no quede nada. Corta si una tanda no avanza (para no quedar en un bucle)
 * y devuelve lo hecho hasta ahí cuando algo falla.
 */
export async function runClearInventory(
  run: () => Promise<ClearBatch>,
  onProgress: (done: number, total: number) => void
): Promise<ClearTotals> {
  const totals: ClearTotals = { deleted: 0, deactivated: 0, reactivated: 0 };
  let total = 0;
  let done = 0;
  for (;;) {
    const batch = await run();
    const processed = batch.deleted + batch.deactivated + batch.reactivated;
    totals.deleted += batch.deleted;
    totals.deactivated += batch.deactivated;
    totals.reactivated += batch.reactivated;
    done += processed;
    total = Math.max(total, done + batch.remaining);
    onProgress(done, total);
    if (batch.remaining === 0) return totals;
    if (processed === 0) throw new Error('El proceso se detuvo antes de terminar. Volvé a intentarlo.');
  }
}
