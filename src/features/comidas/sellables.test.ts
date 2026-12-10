import { describe, expect, it } from 'vitest';
import { groupsWithItems, sellablesByGroup } from './sellables';
import type { FoodCatalog, FoodProduct } from './types';

const product = (id: string, over: Partial<FoodProduct> = {}): FoodProduct => ({
  id, name: id, sku: id, barcode: '', price: 100, stock: 5, isActive: true, tracksStock: true, foodOnly: false, ...over,
});

const catalog = (over: Partial<FoodCatalog> = {}): FoodCatalog => ({
  products: [product('placer'), product('alfajor'), product('asado', { tracksStock: false, stock: 0, foodOnly: true })],
  combos: [{ id: 'c1', name: 'Placer + alfajor', price: 1500, inKitchen: false, isActive: true,
    items: [{ productId: 'placer', quantity: 1 }, { productId: 'alfajor', quantity: 1 }] }],
  groups: [{ id: 'g2', name: 'Parrilla', position: 1 }, { id: 'g1', name: 'Snacks', position: 0 }, { id: 'g3', name: 'Vacío', position: 2 }],
  buttons: [
    { id: 'b1', groupId: 'g1', productId: 'placer', comboId: null, position: 1 },
    { id: 'b2', groupId: 'g1', productId: null, comboId: 'c1', position: 0 },
    { id: 'b3', groupId: 'g2', productId: 'asado', comboId: null, position: 0 },
  ],
  kitchenProductIds: new Set(['asado']),
  ...over,
});

describe('sellablesByGroup', () => {
  it('respeta el orden de los botones y marca lo de cocina', () => {
    const map = sellablesByGroup(catalog());
    expect(map.get('g1')?.map((s) => `${s.kind}:${s.id}`)).toEqual(['combo:c1', 'product:placer']);
    expect(map.get('g2')?.[0]).toMatchObject({ id: 'asado', inKitchen: true, outOfStock: false });
  });
  it('una promo de cocina sin stock se puede vender; un producto sin stock no', () => {
    const map = sellablesByGroup(catalog({ products: [product('placer', { stock: 0 }), product('alfajor'), product('asado', { tracksStock: false, stock: 0 })] }));
    expect(map.get('g1')?.find((s) => s.id === 'placer')?.outOfStock).toBe(true);
    expect(map.get('g2')?.[0].outOfStock).toBe(false);
  });
  it('un combo sin stock de un componente no se puede vender', () => {
    const map = sellablesByGroup(catalog({ products: [product('placer'), product('alfajor', { stock: 0 })] }));
    expect(map.get('g1')?.find((s) => s.id === 'c1')?.outOfStock).toBe(true);
  });
  it('sin comanda de cocina (kiosco) nada va a cocina', () => {
    const map = sellablesByGroup(catalog(), false);
    expect(map.get('g2')?.[0].inKitchen).toBe(false);
  });
  it('los productos y combos desactivados no aparecen', () => {
    const map = sellablesByGroup(catalog({ products: [product('placer', { isActive: false }), product('alfajor'), product('asado', { tracksStock: false })],
      combos: [{ id: 'c1', name: 'x', price: 1, inKitchen: false, isActive: false, items: [] }] }));
    expect(map.get('g1')).toEqual([]);
  });
});

describe('groupsWithItems', () => {
  it('ordena los grupos y oculta los que no tienen botones', () => {
    const c = catalog();
    expect(groupsWithItems(c.groups, sellablesByGroup(c)).map((g) => g.name)).toEqual(['Snacks', 'Parrilla']);
  });
});
