import React from 'react';
import { formatDateTime } from '@/lib/formatters';
import type { PlacedOrder } from '../types';

const DIVIDER = 'border-b border-dashed border-black';

/**
 * Comanda para cocina (ticket térmico de 80 mm): número de pedido bien grande, nombre, lo que se prepara
 * con sus aclaraciones y la nota. Sin precios. Todo en negro y en negrita para que se lea en papel térmico.
 */
export const KitchenTicket: React.FC<{ order: PlacedOrder }> = ({ order }) => (
  <div id="thermal-receipt" className="bg-white text-black font-mono font-bold text-sm leading-snug p-4 max-w-[340px] mx-auto">
    <div className={`text-center pb-2 ${DIVIDER}`}>
      <div className="text-xs uppercase tracking-widest">Cocina</div>
      <div className="text-4xl font-extrabold leading-none my-1">N° {order.orderNumber}</div>
      <div className="text-xs">{formatDateTime(order.createdAt)}</div>
      {order.customerName && <div className="text-base mt-1 break-words">{order.customerName}</div>}
    </div>
    <ul className="py-3 space-y-2">
      {order.kitchen.map((line, i) => (
        <li key={`${line.name}-${i}`}>
          <div className="text-lg font-extrabold break-words">{line.quantity} x {line.name}</div>
          {line.note && <div className="pl-4 text-base break-words">» {line.note}</div>}
        </li>
      ))}
    </ul>
    {order.notes && <div className={`pt-2 border-t border-dashed border-black text-base break-words`}>NOTA: {order.notes}</div>}
  </div>
);
