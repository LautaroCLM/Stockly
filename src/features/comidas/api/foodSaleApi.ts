import { supabase } from '@/lib/supabase';
import { processSaleRpc } from '@/features/inventario/api/salesApi';
import type { KitchenLine } from '../types';
import type { SaleItemPayload } from '../orderMath';

export interface FoodSaleParams {
  companyId: string;
  idempotencyKey: string;
  items: SaleItemPayload[];
  payments: { method: string; amount: number }[];
  customerName: string;
  notes: string;
  kitchen: KitchenLine[];
  customerId?: string | null;
  sellerEmployeeId?: string | null;
}

export interface FoodSaleResponse {
  sale_id: string;
  sale_number: string;
  total_amount: number;
  subtotal: number;
  discount: number;
  created_at: string;
  order_number: number;
  order_date: string;
}

/** Venta de comidas: la venta y el pedido (número del día) se registran juntos en el servidor. */
export async function processFoodSale(p: FoodSaleParams): Promise<FoodSaleResponse> {
  const { data, error } = await (supabase.rpc as unknown as (
    fn: string, args: Record<string, unknown>
  ) => Promise<{ data: unknown; error: { message: string } | null }>)('process_food_sale', {
    p_company_id: p.companyId,
    p_idempotency_key: p.idempotencyKey,
    p_items: p.items,
    p_payments: p.payments,
    p_customer_name: p.customerName || null,
    p_notes: p.notes || null,
    p_lines: p.kitchen,
    p_customer_id: p.customerId ?? null,
    p_seller_employee_id: p.sellerEmployeeId ?? null,
  });
  if (error) throw new Error(error.message);
  return data as FoodSaleResponse;
}

/**
 * Venta rápida sin comanda (kiosco): una venta común con process_sale, sin pedido de cocina.
 * Devuelve la misma forma que la venta de comidas, con número de pedido 0.
 */
export async function processQuickSale(p: FoodSaleParams): Promise<FoodSaleResponse> {
  const res = await processSaleRpc({
    companyId: p.companyId, idempotencyKey: p.idempotencyKey, items: p.items, payments: p.payments,
    customerId: p.customerId ?? null, sellerEmployeeId: p.sellerEmployeeId ?? null,
  });
  return {
    sale_id: res.sale_id, sale_number: res.sale_number, total_amount: res.total_amount, subtotal: res.subtotal,
    discount: res.discount, created_at: res.created_at, order_number: 0, order_date: '',
  };
}
