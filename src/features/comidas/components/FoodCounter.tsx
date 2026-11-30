import React, { useEffect, useMemo, useState } from 'react';
import type { Company } from '@/types';
import type { Customer } from '@/features/clientes/types';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { CheckoutModal } from '@/features/inventario/components/CheckoutModal';
import { ReceiptModal } from '@/features/inventario/components/ReceiptModal';
import { groupsWithItems, sellablesByGroup } from '../sellables';
import { useFoodOrder } from '../hooks/useFoodOrder';
import { useFoodCheckout } from '../hooks/useFoodCheckout';
import { useOrderPrinting } from '../hooks/useOrderPrinting';
import type { FoodCatalog } from '../types';
import { FoodButtonGrid } from './FoodButtonGrid';
import { KitchenPrint } from './KitchenPrint';
import { OrderPanel } from './OrderPanel';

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

/** Mostrador: botones agrupados a la izquierda, pedido a la derecha, cobro y comanda a cocina. */
export const FoodCounter: React.FC<Props> = ({ company, catalog, customers, canConfigure, onConfigure, onSold }) => {
  const order = useFoodOrder();
  const printing = useOrderPrinting();
  const checkout = useFoodCheckout({
    companyId: company.id, order,
    onPlaced: (placed, sale) => { printing.onPlaced(placed, sale); onSold(); },
  });

  const byGroup = useMemo(() => sellablesByGroup(catalog), [catalog]);
  const groups = useMemo(() => groupsWithItems(catalog.groups, byGroup), [catalog.groups, byGroup]);
  const [activeId, setActiveId] = useState('');
  useEffect(() => {
    if (!groups.some((g) => g.id === activeId)) setActiveId(groups[0]?.id ?? '');
  }, [groups, activeId]);

  if (groups.length === 0) {
    return <EmptyGuide guide="comidas" canCreate={canConfigure} onPrimary={onConfigure} />;
  }

  return (
    <>
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_360px] items-start">
        <FoodButtonGrid groups={groups} activeGroupId={activeId} onSelectGroup={setActiveId}
          items={byGroup.get(activeId) ?? []} lines={order.lines} onAdd={order.add} />
        <OrderPanel order={order} onSell={checkout.open} onReprint={printing.canReprint ? printing.reprint : undefined} />
      </div>

      <CheckoutModal isOpen={checkout.isOpen} total={order.total} customers={customers}
        onClose={checkout.close} onConfirmSale={checkout.confirm} />

      {printing.stage === 'kitchen' && printing.lastOrder && (
        <KitchenPrint key={printing.lastOrder.saleId + printing.lastOrder.createdAt} order={printing.lastOrder} onDone={printing.kitchenDone} />
      )}
      <ReceiptModal isOpen={printing.stage === 'receipt' && printing.sale !== null} sale={printing.sale} company={company}
        onClose={printing.closeReceipt} />
    </>
  );
};
