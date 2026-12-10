import type { FoodCatalog, FoodCombo, FoodGroup, FoodProduct, FoodSellable } from './types';

/** Un combo no se puede vender si algún componente que controla stock no alcanza para una unidad. */
export function comboOutOfStock(combo: FoodCombo, products: ReadonlyMap<string, FoodProduct>): boolean {
  return combo.items.some((item) => {
    const product = products.get(item.productId);
    return !product || (product.tracksStock && product.stock < item.quantity);
  });
}

export function productsById(products: readonly FoodProduct[]): Map<string, FoodProduct> {
  return new Map(products.map((p) => [p.id, p]));
}

/** Un producto como algo para vender. Sin comanda de cocina (kiosco) nada va a cocina. */
export function productSellable(product: FoodProduct, catalog: FoodCatalog, kitchen = true): FoodSellable {
  return {
    kind: 'product', id: product.id, name: product.name, price: product.price,
    inKitchen: kitchen && catalog.kitchenProductIds.has(product.id),
    outOfStock: product.tracksStock && product.stock <= 0,
  };
}

/** Lo que se toca en el mostrador, por grupo y en el orden elegido. Los desactivados no aparecen. */
export function sellablesByGroup(catalog: FoodCatalog, kitchen = true): Map<string, FoodSellable[]> {
  const products = productsById(catalog.products);
  const combos = new Map(catalog.combos.map((c) => [c.id, c]));
  const result = new Map<string, FoodSellable[]>(catalog.groups.map((g) => [g.id, []]));

  for (const button of [...catalog.buttons].sort((a, b) => a.position - b.position)) {
    const list = result.get(button.groupId);
    if (!list) continue;
    const product = button.productId ? products.get(button.productId) : undefined;
    const combo = button.comboId ? combos.get(button.comboId) : undefined;
    if (product?.isActive) {
      list.push(productSellable(product, catalog, kitchen));
    } else if (combo?.isActive) {
      list.push({
        kind: 'combo', id: combo.id, name: combo.name, price: combo.price,
        inKitchen: kitchen && combo.inKitchen, outOfStock: comboOutOfStock(combo, products),
      });
    }
  }
  return result;
}

/** Grupos que tienen algo para vender, en su orden. */
export function groupsWithItems(groups: readonly FoodGroup[], byGroup: ReadonlyMap<string, FoodSellable[]>): FoodGroup[] {
  return [...groups].sort((a, b) => a.position - b.position).filter((g) => (byGroup.get(g.id)?.length ?? 0) > 0);
}
