import { useCallback, useRef, useState } from 'react';
import { toUserMessage, isNetworkOrUncertainError } from '@/lib/errorMessages';
import { playSaleSound } from '@/lib/sounds/sale';
import { fromHundredths, toHundredths } from '@/lib/decimal';
import { isIdempotencyMismatchError } from '@/features/inventario/saleIntent';
import { useSaleIntent } from '@/features/inventario/hooks/useSaleIntent';
import type { PaymentEntry, Sale } from '@/features/inventario/types';
import { processQuickSale, processFoodSale, type FoodSaleResponse } from '../api/foodSaleApi';
import { buildSaleItems, kitchenLines } from '../orderMath';
import type { PlacedOrder } from '../types';
import type { FoodOrderState } from './useFoodOrder';

interface Options {
  companyId: string;
  order: FoodOrderState;
  /** Con comanda de cocina: pedido numerado. Sin ella (kiosco): venta normal, sin pedido. */
  kitchen: boolean;
  /** Una venta confirmada: pedido para la comanda y comprobante para el cliente. */
  onPlaced: (placed: PlacedOrder, sale: Sale) => void;
}

type ConfirmResult = { success: boolean; error?: string };

/**
 * Cobro del pedido: misma clave de idempotencia en los reintentos del mismo cobro
 * (el servidor no duplica la venta ni el número de pedido).
 */
export function useFoodCheckout({ companyId, order, kitchen, onPlaced }: Options) {
  const [isOpen, setIsOpen] = useState(false);
  const busyRef = useRef(false);
  const { acquireKey, markUncertain, reset } = useSaleIntent();
  const { lines, customerName, notes, total } = order;

  const confirm = useCallback(async (
    _clientName: string, payments: PaymentEntry[], customerId?: string | null
  ): Promise<ConfirmResult> => {
    if (lines.length === 0) return { success: false, error: 'El pedido está vacío.' };
    if (busyRef.current) return { success: false, error: 'Ya se está procesando una operación de venta.' };
    busyRef.current = true;
    try {
      const items = buildSaleItems(lines);
      // Sin comanda (kiosco) no viajan cocina, nombre ni nota: es una venta común
      const kitchenItems = kitchen ? kitchenLines(lines) : [];
      const request = {
        companyId, items, kitchen: kitchenItems, customerId: customerId ?? null,
        customerName: kitchen ? customerName.trim() : '', notes: kitchen ? notes.trim() : '',
        payments: payments.map((p) => ({ method: p.method, amount: p.amount })),
      };
      const key = acquireKey(companyId, JSON.stringify(request));
      const res: FoodSaleResponse = kitchen
        ? await processFoodSale({ ...request, idempotencyKey: key })
        : await processQuickSale({ ...request, idempotencyKey: key });
      reset();
      playSaleSound();

      const name = request.customerName;
      const placed: PlacedOrder = {
        saleId: res.sale_id, saleNumber: res.sale_number, orderNumber: res.order_number, orderDate: res.order_date,
        customerName: name, notes: request.notes, createdAt: res.created_at, kitchen: kitchenItems,
      };
      const sale: Sale = {
        id: res.sale_id, tenantId: companyId, saleNumber: res.sale_number, createdAt: res.created_at,
        clientName: kitchen ? `Pedido N° ${res.order_number}${name ? ` · ${name}` : ''}` : 'Consumidor final',
        customerId: customerId ?? null,
        items: lines.map((l) => ({
          productId: l.refId, sku: '', name: l.name, unitPrice: l.unitPrice, quantity: l.quantity,
          subtotal: fromHundredths(toHundredths(l.unitPrice) * l.quantity), currentStock: 0,
        })),
        subtotal: res.subtotal, discountPercent: 0, discountAmount: res.discount, total: res.total_amount,
        payments, status: 'completada',
      };
      order.clear();
      setIsOpen(false);
      onPlaced(placed, sale);
      return { success: true };
    } catch (err) {
      const message = toUserMessage(err, 'Error inesperado al procesar la venta.');
      if (isIdempotencyMismatchError(message)) {
        reset();
        return { success: false, error: 'Un intento anterior de este pedido ya quedó registrado con otros datos. Revisá el historial de ventas antes de volver a cobrar.' };
      }
      if (isNetworkOrUncertainError(err)) {
        markUncertain();
        return { success: false, error: 'No pudimos confirmar si la venta se registró por un problema de conexión. Reintentá: si ya se registró, no se va a duplicar.' };
      }
      return { success: false, error: message };
    } finally {
      busyRef.current = false;
    }
  }, [companyId, kitchen, lines, customerName, notes, order, onPlaced, acquireKey, markUncertain, reset]);

  return { isOpen, open: useCallback(() => setIsOpen(true), []), close: useCallback(() => setIsOpen(false), []), confirm, total };
}
