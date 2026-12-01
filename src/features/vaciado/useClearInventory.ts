import { useCallback, useState } from 'react';
import { toUserMessage } from '@/lib/errorMessages';
import { clearInventoryBatch, runClearInventory, type ClearMode, type ClearTotals } from './clearInventoryApi';

export type ClearState =
  | { status: 'idle' }
  | { status: 'running'; done: number; total: number }
  | { status: 'done'; mode: ClearMode; totals: ClearTotals }
  | { status: 'error'; message: string };

/** Vacía, desactiva o reactiva el inventario de la empresa, tanda por tanda. */
export function useClearInventory(companyId: string) {
  const [state, setState] = useState<ClearState>({ status: 'idle' });

  const run = useCallback(async (mode: ClearMode, confirmName: string) => {
    setState({ status: 'running', done: 0, total: 0 });
    try {
      const totals = await runClearInventory(() => clearInventoryBatch(companyId, mode, confirmName), (done, total) => setState({ status: 'running', done, total }));
      setState({ status: 'done', mode, totals });
    } catch (err) {
      setState({ status: 'error', message: toUserMessage(err, 'No se pudo completar la acción.') });
    }
  }, [companyId]);

  return { state, run, reset: () => setState({ status: 'idle' }) };
}
