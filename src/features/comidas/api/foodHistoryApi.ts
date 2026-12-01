import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errorMessages';
import { fetchSalesByIds } from '@/features/ventas/api/salesHistoryApi';
import { parseKitchenLines } from '../historyModel';
import type { FoodHistoryOrder } from '../types';

/** Pedidos de comidas de un día (AAAA-MM-DD, hora de Argentina), del último al primero, con su venta. */
export async function fetchFoodOrders(companyId: string, date: string): Promise<FoodHistoryOrder[]> {
  const { data, error } = await supabase
    .from('food_orders')
    .select('id, sale_id, order_date, order_number, customer_name, notes, lines, created_at')
    .eq('company_id', companyId)
    .eq('order_date', date)
    .order('order_number', { ascending: false });
  if (error) throw new Error(toUserMessage(error, 'No se pudo cargar el historial del mostrador.'));

  const rows = data ?? [];
  const sales = new Map((await fetchSalesByIds(companyId, rows.map((r) => r.sale_id))).map((s) => [s.id, s]));
  return rows.map((r) => ({
    id: r.id,
    saleId: r.sale_id,
    orderNumber: r.order_number,
    orderDate: r.order_date,
    createdAt: r.created_at,
    customerName: r.customer_name ?? '',
    notes: r.notes ?? '',
    kitchen: parseKitchenLines(r.lines),
    sale: sales.get(r.sale_id) ?? null,
  }));
}
