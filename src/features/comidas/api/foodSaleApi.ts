import { supabase } from '@/lib/supabase';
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
