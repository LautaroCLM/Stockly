import { useCallback, useEffect, useState } from 'react';
import type { Sale } from '@/features/inventario/types';
import { fetchArcaSettings } from '../api/arcaSettingsApi';

const WANTED_KEY = (companyId: string) => `stockly:checkout-invoice:${companyId}`;

/**
 * Casilla "Facturar" del cobro: solo se ofrece con permiso de facturación y la empresa con punto de
 * venta de ARCA cargado. La elección se recuerda en esta PC (hay comercios que facturan todo).
 * Al terminar una venta con la casilla marcada, queda pendiente para abrir la factura.
 */
export function useCheckoutInvoicing(companyId: string, canInvoice: boolean) {
  const [available, setAvailable] = useState(false);
  const [wanted, setWantedState] = useState(() => localStorage.getItem(WANTED_KEY(companyId)) === '1');
  const [saleToInvoice, setSaleToInvoice] = useState<Sale | null>(null);

  useEffect(() => {
    setWantedState(localStorage.getItem(WANTED_KEY(companyId)) === '1');
    if (!canInvoice) return setAvailable(false);
    let alive = true;
    fetchArcaSettings(companyId)
      .then((s) => alive && setAvailable(s.pointOfSale !== null))
      .catch(() => alive && setAvailable(false));
    return () => { alive = false; };
  }, [companyId, canInvoice]);

  const setWanted = useCallback((value: boolean) => {
    setWantedState(value);
    localStorage.setItem(WANTED_KEY(companyId), value ? '1' : '0');
  }, [companyId]);

  /** Después de cobrar: si había que facturar, devuelve true y deja la venta lista para la factura. */
  const takeSale = useCallback((sale: Sale): boolean => {
    if (!available || !wanted || sale.total <= 0) return false;
    setSaleToInvoice(sale);
    return true;
  }, [available, wanted]);

  return { available, wanted, setWanted, takeSale, saleToInvoice, clear: () => setSaleToInvoice(null) };
}

export type CheckoutInvoicing = ReturnType<typeof useCheckoutInvoicing>;
