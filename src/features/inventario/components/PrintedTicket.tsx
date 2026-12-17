import React, { useEffect, useState } from 'react';
import { prefersReducedMotion, readCartEffect } from '@/lib/cartEffects';
import { isLiteModeActive } from '@/lib/liteMode';
import { playPrinterSound } from '@/lib/sounds/printer';
import { shouldPrintTicket } from './shouldPrintTicket';

interface PrintedTicketProps {
  /** Venta recién hecha (al reabrir un comprobante desde el historial se muestra directo). */
  fresh: boolean;
  children: React.ReactNode;
}

/**
 * El ticket sale de una ranura, de a tirones, como de una impresora térmica (~1 s; ver
 * styles/ticketPrint.css). Es solo en pantalla: no frena los botones ni cambia la impresión real.
 */
export const PrintedTicket: React.FC<PrintedTicketProps> = ({ fresh, children }) => {
  // Se decide una sola vez al abrir: si cambia algo después, no se repite
  const [play] = useState(() => shouldPrintTicket({
    fresh,
    enabled: readCartEffect('ticket'),
    lite: isLiteModeActive(),
    reducedMotion: prefersReducedMotion(),
  }));

  useEffect(() => {
    if (play && readCartEffect('sound')) playPrinterSound();
  }, [play]);

  if (!play) return <>{children}</>;

  return (
    <div className="max-w-[352px] mx-auto">
      <div aria-hidden className="ticket-slot print:hidden" />
      <div className="ticket-feed-clip">
        <div className="ticket-feed">{children}</div>
      </div>
    </div>
  );
};
