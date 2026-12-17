import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Company } from '@/types';
import type { Customer } from '@/features/clientes/types';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { CheckoutModal } from '@/features/inventario/components/CheckoutModal';
import { ReceiptModal } from '@/features/inventario/components/ReceiptModal';
import { groupsWithItems, sellablesByGroup } from '../sellables';
import { findScannedItem } from '../scanLookup';
import { useFoodOrder } from '../hooks/useFoodOrder';
import { useFoodCheckout } from '../hooks/useFoodCheckout';
import { useOrderPrinting } from '../hooks/useOrderPrinting';
import type { FoodCatalog, FoodSellable } from '../types';
import { FoodButtonGrid } from './FoodButtonGrid';
import { KitchenPrint } from './KitchenPrint';
import { OrderPanel } from './OrderPanel';
import { ScanBox } from './ScanBox';

interface Props {
  company: Company;
  catalog: FoodCatalog;
  customers: Customer[];
  /** Puede armar la pantalla (grupos y botones): se ofrece cuando todavía no hay nada. */
  canConfigure: boolean;
  onConfigure: () => void;
  /** Tras una venta: vuelve a leer el stock de los productos. */
  onSold: () => void;
}

/** En PC (mouse) el lector queda siempre enfocado; en celular o tablet no, para no abrir el teclado a cada rato. */
const canAutoFocus = () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: fine)').matches === true;

/**
 * Mostrador: lector de códigos y botones agrupados a la izquierda, pedido a la derecha y cobro.
 * Con comanda de cocina sale el pedido numerado; sin ella (kiosco) es una venta común.
 */
export const FoodCounter: React.FC<Props> = ({ company, catalog, customers, canConfigure, onConfigure, onSold }) => {
  const kitchen = company.foodKitchenEnabled !== false;
  const order = useFoodOrder();
  const printing = useOrderPrinting();
  const checkout = useFoodCheckout({
    companyId: company.id, order, kitchen,
    onPlaced: (placed, sale) => { printing.onPlaced(placed, sale); onSold(); },
  });

  const byGroup = useMemo(() => sellablesByGroup(catalog, kitchen), [catalog, kitchen]);
  const groups = useMemo(() => groupsWithItems(catalog.groups, byGroup), [catalog.groups, byGroup]);
  const [activeId, setActiveId] = useState('');
  useEffect(() => {
    if (!groups.some((g) => g.id === activeId)) setActiveId(groups[0]?.id ?? '');
  }, [groups, activeId]);

  const scanRef = useRef<HTMLInputElement>(null);
  const refocus = useCallback(() => { if (canAutoFocus()) scanRef.current?.focus(); }, []);
  // Tras cobrar y cerrar el comprobante, el lector vuelve a quedar listo
  useEffect(() => { if (!checkout.isOpen && printing.stage === null) refocus(); }, [checkout.isOpen, printing.stage, refocus]);

  const { add } = order;
  const addAndRefocus = useCallback((item: FoodSellable) => { add(item); refocus(); }, [add, refocus]);
  const scan = useCallback((text: string) => {
    const found = findScannedItem(catalog, text, kitchen);
    if (!found.ok) return found.message;
    add(found.item);
    return null;
  }, [catalog, kitchen, add]);

  // Con cocina hacen falta botones; sin cocina alcanza el lector, así que se puede vender igual
  if (groups.length === 0 && kitchen) {
    return <EmptyGuide guide="comidas" canCreate={canConfigure} onPrimary={onConfigure} />;
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
        <div className="space-y-4 min-w-0">
          <ScanBox ref={scanRef} onScan={scan} />
          {groups.length > 0 ? (
            <FoodButtonGrid groups={groups} activeGroupId={activeId} onSelectGroup={setActiveId}
              items={byGroup.get(activeId) ?? []} lines={order.lines} onAdd={addAndRefocus} />
          ) : (
            <p className="rounded-xl border border-dashed border-border p-6 text-center text-xs text-text-muted">
              Para lo que no tiene código (golosinas sueltas, cargas, fotocopias) podés armar botones en Configuración.
            </p>
          )}
        </div>
        <OrderPanel order={order} kitchen={kitchen} onSell={checkout.open} onReprint={printing.canReprint ? printing.reprint : undefined} />
      </div>

      <CheckoutModal isOpen={checkout.isOpen} total={order.total} customers={customers}
        onClose={checkout.close} onConfirmSale={checkout.confirm} />

      {printing.stage === 'kitchen' && printing.lastOrder && (
        <KitchenPrint key={printing.lastOrder.saleId + printing.lastOrder.createdAt} order={printing.lastOrder} onDone={printing.kitchenDone} />
      )}
      {/* Solo se llega acá después de cobrar: el ticket siempre sale "impreso" */}
      <ReceiptModal isOpen={printing.stage === 'receipt' && printing.sale !== null} sale={printing.sale} company={company} fresh
        onClose={printing.closeReceipt} />
    </>
  );
};
