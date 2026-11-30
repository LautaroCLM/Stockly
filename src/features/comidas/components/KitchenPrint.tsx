import React, { useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { KitchenTicket } from './KitchenTicket';
import type { PlacedOrder } from '../types';

interface Props {
  order: PlacedOrder;
  /** La comanda ya se mandó a imprimir (o se cerró el diálogo de impresión). */
  onDone: () => void;
}

/** Tiempo máximo de espera al diálogo de impresión antes de seguir con el comprobante. */
const MAX_WAIT_MS = 30000;

/**
 * Imprime la comanda apenas se monta. Es la única hoja de impresión mientras está en pantalla
 * (el comprobante del cliente se muestra recién después), para que salgan separadas.
 */
export const KitchenPrint: React.FC<Props> = ({ order, onDone }) => {
  // Una referencia: aunque cambie la función, no se vuelve a imprimir
  const doneRef = useRef(onDone);
  doneRef.current = onDone;
  useEffect(() => {
    let finished = false;
    const finish = () => {
      if (finished) return;
      finished = true;
      doneRef.current();
    };
    window.addEventListener('afterprint', finish);
    const start = window.setTimeout(() => window.print(), 150);
    const fallback = window.setTimeout(finish, MAX_WAIT_MS);
    return () => {
      window.removeEventListener('afterprint', finish);
      window.clearTimeout(start);
      window.clearTimeout(fallback);
    };
  }, []);

  return createPortal(<div id="print-root"><KitchenTicket order={order} /></div>, document.body);
};
