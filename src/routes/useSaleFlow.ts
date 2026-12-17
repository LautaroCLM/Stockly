import { useCallback, useState } from 'react';
import type { Customer } from '@/features/clientes/types';
import type { Product, Sale } from '@/features/inventario/types';
import type { useCart } from '@/features/inventario/hooks/useCart';
import { useCheckout } from '@/features/inventario/hooks/useCheckout';
import { useOpenCartShortcut } from '@/features/inventario/hooks/useOpenCartShortcut';
import { useSaleNotice } from '@/features/ventas/hooks/useSaleNotice';
import { useSalePricing } from '@/features/listas/hooks/useSalePricing';
import { useSellers } from '@/features/comisiones/hooks/useSellers';
import { useCheckoutInvoicing } from '@/features/facturacion/hooks/useCheckoutInvoicing';

interface SaleFlowOptions {
  companyId: string;
  cart: ReturnType<typeof useCart>;
  products: Product[];
  customers: Customer[];
  reloadProducts: () => Promise<void>;
  /** Quien puede anular ventas ve "Deshacer" en el aviso de venta. */
  canCancelSales: boolean;
  /** El Master Admin puede cambiar la lista de precios de una venta. */
  isAdmin: boolean;
  /** Permiso de facturación (casilla "Facturar" del cobro). */
  canInvoice: boolean;
}

/** Venta en mostrador: carrito abierto/cerrado, cobro, comprobante, aviso con Deshacer y atajo F4. */
export function useSaleFlow({ companyId, cart, products, customers, reloadProducts, canCancelSales, isAdmin, canInvoice }: SaleFlowOptions) {
  const invoicing = useCheckoutInvoicing(companyId, canInvoice);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [receiptSale, setReceiptSale] = useState<Sale | null>(null);
  // El comprobante de una venta recién cobrada sale "impreso"; el que se reabre desde el historial, no
  const [receiptFresh, setReceiptFresh] = useState(false);
  const viewReceipt = useCallback((sale: Sale | null) => {
    setReceiptFresh(false);
    setReceiptSale(sale);
  }, []);

  const closeReceiptAndReload = useCallback(() => {
    setReceiptSale(null);
    void reloadProducts();
  }, [reloadProducts]);
  const notifySale = useSaleNotice({ companyId, canCancel: canCancelSales, onUndone: closeReceiptAndReload });
  const showReceipt = useCallback((sale: Sale | null) => {
    setIsCartOpen(false);
    // Con "Facturar" marcado se abre la factura (que se emite sola) en lugar del ticket
    if (sale && invoicing.takeSale(sale)) setReceiptSale(null);
    else {
      setReceiptFresh(true);
      setReceiptSale(sale);
    }
    if (sale) notifySale(sale);
  }, [notifySale, invoicing]);

  const checkout = useCheckout({ companyId, cart, products, customers, reloadProducts, onSaleCompleted: showReceipt });
  const pricing = useSalePricing({
    companyId, products, customers, isAdmin, active: checkout.isCheckoutOpen, applyPrices: cart.applyPrices,
  });

  const sellers = useSellers(companyId);

  const openCart = useCallback(() => setIsCartOpen(true), []);
  const closeCart = useCallback(() => setIsCartOpen(false), []);
  useOpenCartShortcut(openCart);

  const getItemQuantityInCart = useCallback(
    (productId: string) => cart.items.find((i) => i.productId === productId)?.quantity ?? 0,
    [cart.items]
  );

  return { isCartOpen, openCart, closeCart, receiptSale, receiptFresh, setReceiptSale, viewReceipt, checkout, pricing, sellers, invoicing, getItemQuantityInCart };
}
