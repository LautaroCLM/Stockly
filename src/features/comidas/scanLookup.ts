import { foldText } from '@/features/inventario/searchSuggestions';
import { comboOutOfStock, productSellable, productsById } from './sellables';
import type { FoodCatalog, FoodSellable } from './types';

export type ScanResult = { ok: true; item: FoodSellable } | { ok: false; message: string };

/**
 * Lo que leyó el lector (o se escribió en el campo del mostrador): código de barras, después SKU
 * y por último nombre exacto (sin importar mayúsculas ni tildes). Sirve con cualquier producto
 * del inventario, tenga botón o no. Los combos se encuentran por su nombre.
 */
export function findScannedItem(catalog: FoodCatalog, text: string, kitchen: boolean): ScanResult {
  const query = text.trim();
  if (query === '') return { ok: false, message: 'Escaneá o escribí un código.' };
  const folded = foldText(query);

  const byBarcode = catalog.products.filter((p) => p.barcode !== '' && p.barcode === query);
  const bySku = catalog.products.filter((p) => p.sku !== '' && foldText(p.sku) === folded);
  const byName = catalog.products.filter((p) => foldText(p.name) === folded);
  const matches = [byBarcode, bySku, byName].find((list) => list.length > 0) ?? [];

  // Con varias coincidencias vale la única activa (un producto viejo desactivado no estorba)
  const active = matches.filter((p) => p.isActive);
  const product = matches.length > 1 ? (active.length === 1 ? active[0] : null) : matches[0];
  if (matches.length > 1 && !product) {
    return { ok: false, message: `Hay ${matches.length} productos con "${query}". Elegilo con un botón o corregí los códigos en Inventario.` };
  }
  if (product) {
    if (!product.isActive) return { ok: false, message: `"${product.name}" está desactivado.` };
    const item = productSellable(product, catalog, kitchen);
    return item.outOfStock ? { ok: false, message: `"${product.name}" no tiene stock.` } : { ok: true, item };
  }

  const combo = catalog.combos.find((c) => c.isActive && foldText(c.name) === folded);
  if (combo) {
    if (comboOutOfStock(combo, productsById(catalog.products))) return { ok: false, message: `El combo "${combo.name}" no tiene stock.` };
    return { ok: true, item: { kind: 'combo', id: combo.id, name: combo.name, price: combo.price, inKitchen: kitchen && combo.inKitchen, outOfStock: false } };
  }
  return { ok: false, message: `No hay ningún producto con el código "${query}".` };
}
