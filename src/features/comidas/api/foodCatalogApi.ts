import { supabase } from '@/lib/supabase';
import { fetchAllRows } from '@/lib/fetchAllRows';
import { toUserMessage } from '@/lib/errorMessages';
import type { FoodButton, FoodCatalog, FoodCombo, FoodGroup, FoodProduct } from '../types';

/**
 * Todo lo que necesita el módulo Comidas: productos (del inventario y promos de cocina), combos con sus
 * componentes, grupos con sus botones y qué se prepara en cocina. Lo ve quien tenga acceso al módulo.
 */
export async function fetchFoodCatalog(companyId: string): Promise<FoodCatalog> {
  const [products, combos, comboItems, groups, buttons, kitchen] = await Promise.all([
    fetchAllRows((from, to) =>
      supabase.from('products')
        .select('id, name, sku, barcode, selling_price, current_stock, is_active, tracks_stock, food_only')
        .eq('company_id', companyId).order('name', { ascending: true }).order('id', { ascending: true }).range(from, to)),
    supabase.from('food_combos').select('id, name, price, in_kitchen, is_active').eq('company_id', companyId).order('name'),
    supabase.from('food_combo_items').select('combo_id, product_id, quantity').eq('company_id', companyId),
    supabase.from('food_groups').select('id, name, position').eq('company_id', companyId).order('position').order('name'),
    supabase.from('food_group_buttons').select('id, group_id, product_id, combo_id, position').eq('company_id', companyId).order('position'),
    supabase.from('food_kitchen_products').select('product_id').eq('company_id', companyId),
  ]);

  const failure = products.error ?? combos.error ?? comboItems.error ?? groups.error ?? buttons.error ?? kitchen.error;
  if (failure) throw new Error(toUserMessage(failure, 'No se pudo cargar el módulo de comidas.'));

  const itemsByCombo = new Map<string, FoodCombo['items']>();
  for (const row of comboItems.data ?? []) {
    const list = itemsByCombo.get(row.combo_id) ?? [];
    list.push({ productId: row.product_id, quantity: Number(row.quantity) });
    itemsByCombo.set(row.combo_id, list);
  }

  return {
    products: products.data.map((r): FoodProduct => ({
      id: r.id, name: r.name, sku: r.sku, barcode: r.barcode ?? '', price: Number(r.selling_price), stock: Number(r.current_stock),
      isActive: r.is_active, tracksStock: r.tracks_stock, foodOnly: r.food_only,
    })),
    combos: (combos.data ?? []).map((r): FoodCombo => ({
      id: r.id, name: r.name, price: Number(r.price), inKitchen: r.in_kitchen, isActive: r.is_active, items: itemsByCombo.get(r.id) ?? [],
    })),
    groups: (groups.data ?? []).map((r): FoodGroup => ({ id: r.id, name: r.name, position: r.position })),
    buttons: (buttons.data ?? []).map((r): FoodButton => ({
      id: r.id, groupId: r.group_id, productId: r.product_id, comboId: r.combo_id, position: r.position,
    })),
    kitchenProductIds: new Set((kitchen.data ?? []).map((r) => r.product_id)),
  };
}
