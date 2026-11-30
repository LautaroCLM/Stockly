import { foldText } from '@/features/inventario/searchSuggestions';
import type { Product } from '@/features/inventario/types';

/**
 * Producto que coincide exactamente con lo escrito: código de barras, SKU o nombre
 * (sin importar mayúsculas ni tildes). Sirve para el lector de códigos y para elegir una sugerencia.
 * Devuelve null si no hay coincidencia exacta o si el texto es ambiguo (varios productos iguales).
 */
export function findProductByText(products: readonly Product[], text: string): Product | null {
  const query = text.trim();
  if (query === '') return null;
  const folded = foldText(query);
  const unique = (matches: Product[]) => (matches.length === 1 ? matches[0] : null);

  const byBarcode = products.filter((p) => p.barcode !== '' && p.barcode === query);
  if (byBarcode.length > 0) return unique(byBarcode);
  const bySku = products.filter((p) => p.sku !== '' && foldText(p.sku) === folded);
  if (bySku.length > 0) return unique(bySku);
  return unique(products.filter((p) => foldText(p.name) === folded));
}
