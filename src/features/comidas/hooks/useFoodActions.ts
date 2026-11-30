import { useCallback, useState } from 'react';
import { useToast } from '@/components/feedback/ToastProvider';
import { toUserMessage } from '@/lib/errorMessages';

/**
 * Corre un cambio de la configuración: avisa si falla, vuelve a leer el catálogo al terminar
 * y bloquea los demás botones mientras tanto para no mezclar cambios.
 */
export function useFoodActions(reload: () => Promise<void>) {
  const { notify } = useToast();
  const [isBusy, setIsBusy] = useState(false);

  const run = useCallback(async (action: () => Promise<void>, successMessage?: string): Promise<boolean> => {
    setIsBusy(true);
    try {
      await action();
      await reload();
      if (successMessage) notify({ message: successMessage });
      return true;
    } catch (err) {
      notify({ message: toUserMessage(err, 'No se pudo guardar el cambio.'), tone: 'error' });
      await reload().catch(() => undefined);
      return false;
    } finally {
      setIsBusy(false);
    }
  }, [reload, notify]);

  return { run, isBusy };
}

export type FoodActions = ReturnType<typeof useFoodActions>;
