import { supabase } from '@/lib/supabase';
import { toUserMessage } from '@/lib/errorMessages';
import type { FoodComboItem } from '../types';

function check(error: unknown, fallback: string): void {
  if (error) {
    const message = toUserMessage(error, fallback);
    // Nombre repetido (índices únicos de grupos y combos)
    if (/uq_food_(groups|combos)_name|duplicate key/i.test(message)) throw new Error('Ya existe uno con ese nombre.');
    throw new Error(message);
  }
}

/* ---------- Grupos y botones ---------- */

export async function createGroup(companyId: string, name: string, position: number): Promise<void> {
  const { error } = await supabase.from('food_groups').insert({ company_id: companyId, name: name.trim(), position });
  check(error, 'No se pudo crear el grupo.');
}

export async function renameGroup(companyId: string, groupId: string, name: string): Promise<void> {
  const { error } = await supabase.from('food_groups').update({ name: name.trim() }).eq('company_id', companyId).eq('id', groupId);
  check(error, 'No se pudo cambiar el nombre del grupo.');
}

export async function deleteGroup(companyId: string, groupId: string): Promise<void> {
  const { error } = await supabase.from('food_groups').delete().eq('company_id', companyId).eq('id', groupId);
  check(error, 'No se pudo borrar el grupo.');
}

/** Guarda el orden de los grupos: la posición de cada uno es su lugar en la lista. */
export async function saveGroupOrder(companyId: string, orderedIds: readonly string[]): Promise<void> {
  const results = await Promise.all(orderedIds.map((id, position) =>
    supabase.from('food_groups').update({ position }).eq('company_id', companyId).eq('id', id)));
  check(results.find((r) => r.error)?.error, 'No se pudo guardar el orden de los grupos.');
}

export async function addButton(
  companyId: string, groupId: string, target: { productId: string } | { comboId: string }, position: number
): Promise<void> {
  const { error } = await supabase.from('food_group_buttons').insert({
    company_id: companyId, group_id: groupId, position,
    product_id: 'productId' in target ? target.productId : null,
    combo_id: 'comboId' in target ? target.comboId : null,
  });
  check(error, 'No se pudo agregar el botón.');
}

export async function removeButton(companyId: string, buttonId: string): Promise<void> {
  const { error } = await supabase.from('food_group_buttons').delete().eq('company_id', companyId).eq('id', buttonId);
  check(error, 'No se pudo quitar el botón.');
}

export async function saveButtonOrder(companyId: string, orderedIds: readonly string[]): Promise<void> {
  const results = await Promise.all(orderedIds.map((id, position) =>
    supabase.from('food_group_buttons').update({ position }).eq('company_id', companyId).eq('id', id)));
  check(results.find((r) => r.error)?.error, 'No se pudo guardar el orden de los botones.');
}

/* ---------- Combos ---------- */

export interface SaveComboParams {
  companyId: string;
  id?: string;
  name: string;
  price: number;
  inKitchen: boolean;
  isActive: boolean;
  items: FoodComboItem[];
}

/** Crea o edita un combo. Los componentes se agregan antes de quitar los viejos: si algo falla, el combo no queda vacío. */
export async function saveCombo(p: SaveComboParams): Promise<void> {
  const fields = { name: p.name.trim(), price: p.price, in_kitchen: p.inKitchen, is_active: p.isActive };
  let comboId = p.id;
  if (comboId) {
    const { error } = await supabase.from('food_combos').update(fields).eq('company_id', p.companyId).eq('id', comboId);
    check(error, 'No se pudo guardar el combo.');
  } else {
    const { data, error } = await supabase.from('food_combos').insert({ company_id: p.companyId, ...fields }).select('id').single();
    check(error, 'No se pudo crear el combo.');
    comboId = data?.id;
  }
  if (!comboId) throw new Error('No se pudo guardar el combo.');

  const rows = p.items.map((i) => ({ company_id: p.companyId, combo_id: comboId, product_id: i.productId, quantity: i.quantity }));
  const upsert = await supabase.from('food_combo_items').upsert(rows, { onConflict: 'combo_id,product_id' });
  check(upsert.error, 'No se pudieron guardar los productos del combo.');

  const keep = p.items.map((i) => i.productId);
  const removal = await supabase.from('food_combo_items').delete()
    .eq('company_id', p.companyId).eq('combo_id', comboId).not('product_id', 'in', `(${keep.join(',')})`);
  check(removal.error, 'No se pudieron actualizar los productos del combo.');
}

/* ---------- Cocina y promos de cocina ---------- */

export async function setKitchenProduct(companyId: string, productId: string, inKitchen: boolean): Promise<void> {
  const { error } = inKitchen
    ? await supabase.from('food_kitchen_products').upsert({ company_id: companyId, product_id: productId }, { onConflict: 'company_id,product_id' })
    : await supabase.from('food_kitchen_products').delete().eq('company_id', companyId).eq('product_id', productId);
  check(error, 'No se pudo cambiar si se prepara en cocina.');
}

export async function createFoodProduct(companyId: string, name: string, price: number, inKitchen: boolean): Promise<void> {
  const { error } = await supabase.rpc('create_food_product', { p_company_id: companyId, p_name: name, p_price: price, p_in_kitchen: inKitchen });
  check(error, 'No se pudo crear la promo.');
}

export async function updateFoodProduct(companyId: string, productId: string, name: string, price: number, isActive: boolean): Promise<void> {
  const { error } = await supabase.rpc('update_food_product', {
    p_company_id: companyId, p_product_id: productId, p_name: name, p_price: price, p_is_active: isActive,
  });
  check(error, 'No se pudo guardar la promo.');
}
