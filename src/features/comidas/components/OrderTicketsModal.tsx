import React, { useState } from 'react';
import { createPortal } from 'react-dom';
import { ChefHat, Printer, Receipt, X } from 'lucide-react';
import type { Company } from '@/types';
import { Button } from '@/components/ui/Button';
import { ModalFrame } from '@/components/motion/ModalFrame';
import { ReceiptTicket } from '@/features/inventario/components/ReceiptTicket';
import { useCompanyLogo } from '@/features/logo/hooks/useCompanyLogo';
import { useDocumentSettings } from '@/features/documentos/hooks/useDocumentSettings';
import { orderTitle, placedFromOrder, receiptSale } from '../historyModel';
import type { FoodHistoryOrder } from '../types';
import { KitchenTicket } from './KitchenTicket';

interface Props {
  order: FoodHistoryOrder;
  company: Company;
  onClose: () => void;
}

type View = 'receipt' | 'kitchen';

const TAB = 'px-3 h-8 rounded-lg text-xs font-semibold flex items-center gap-1.5 border transition-colors';

/** Tickets de un pedido ya cobrado: el recibo del cliente y la comanda de cocina (con aclaraciones), para ver o reimprimir. */
export const OrderTicketsModal: React.FC<Props> = ({ order, company, onClose }) => {
  const { settings } = useDocumentSettings(company.id, true);
  const { logo } = useCompanyLogo(company.id);
  const sale = receiptSale(order);
  const hasKitchen = order.kitchen.length > 0;
  const [view, setView] = useState<View>('receipt');
  const active: View = view === 'kitchen' && hasKitchen ? 'kitchen' : 'receipt';

  const ticket = active === 'kitchen'
    ? <KitchenTicket order={placedFromOrder(order)} />
    : sale ? <ReceiptTicket sale={sale} company={company} settings={settings} logo={logo} /> : <p className="text-xs text-text-muted text-center py-8">No se pudo leer la venta de este pedido.</p>;

  return (
    <>
      <ModalFrame ariaLabel={orderTitle(order)} onBackdropClick={onClose} panelClassName="max-w-lg">
        <div className="p-4 px-6 border-b border-border flex items-center justify-between gap-3 bg-surface-2/60">
          <h2 className="text-sm font-bold text-text-primary truncate">{orderTitle(order)}</h2>
          <button type="button" onClick={onClose} aria-label="Cerrar" className="p-1 rounded-lg text-text-muted hover:text-text-primary hover:bg-surface-2"><X size={18} /></button>
        </div>
        <div role="tablist" aria-label="Ticket" className="px-6 pt-4 flex gap-2">
          <button type="button" role="tab" aria-selected={active === 'receipt'} onClick={() => setView('receipt')}
            className={`${TAB} ${active === 'receipt' ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-text-secondary border-border'}`}><Receipt size={13} />Recibo</button>
          <button type="button" role="tab" aria-selected={active === 'kitchen'} disabled={!hasKitchen} onClick={() => setView('kitchen')}
            title={hasKitchen ? undefined : 'Este pedido no tuvo nada para cocina'}
            className={`${TAB} disabled:opacity-40 ${active === 'kitchen' ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-text-secondary border-border'}`}><ChefHat size={13} />Comanda</button>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto p-6">{ticket}</div>
        <div className="p-4 px-6 border-t border-border bg-surface-2/60 flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={onClose}>Cerrar</Button>
          <Button onClick={() => window.print()} disabled={active === 'receipt' && !sale}><Printer size={15} /><span>Imprimir {active === 'kitchen' ? 'comanda' : 'recibo'}</span></Button>
        </div>
      </ModalFrame>
      {/* Copia que solo se ve al imprimir: sale únicamente el ticket elegido */}
      {createPortal(<div id="print-root">{ticket}</div>, document.body)}
    </>
  );
};
