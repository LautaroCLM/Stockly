import type { Sale } from '@/features/inventario/types';

/** Producto del inventario (o promo de cocina) que se puede poner en un botón o en un combo. */
export interface FoodProduct {
  id: string;
  name: string;
  sku: string;
  /** Código de barras ('' si no tiene): para el lector del mostrador. */
  barcode: string;
  price: number;
  stock: number;
  isActive: boolean;
  /** false: promo de cocina que se vende sin controlar stock. */
  tracksStock: boolean;
  /** true: solo existe en el módulo Comidas. */
  foodOnly: boolean;
}

export interface FoodComboItem {
  productId: string;
  quantity: number;
}

export interface FoodCombo {
  id: string;
  name: string;
  price: number;
  inKitchen: boolean;
  isActive: boolean;
  items: FoodComboItem[];
}

export interface FoodGroup {
  id: string;
  name: string;
  position: number;
}

/** Botón de un grupo: apunta a un producto o a un combo. */
export interface FoodButton {
  id: string;
  groupId: string;
  productId: string | null;
  comboId: string | null;
  position: number;
}

export interface FoodCatalog {
  products: FoodProduct[];
  combos: FoodCombo[];
  groups: FoodGroup[];
  buttons: FoodButton[];
  /** Productos que se preparan en cocina (salen en la comanda). */
  kitchenProductIds: ReadonlySet<string>;
}

export type FoodItemKind = 'product' | 'combo';

/** Lo que se puede tocar en el mostrador. */
export interface FoodSellable {
  kind: FoodItemKind;
  id: string;
  name: string;
  price: number;
  inKitchen: boolean;
  /** Sin stock para vender (solo productos que controlan stock). */
  outOfStock: boolean;
}

/** Línea del pedido en armado. */
export interface OrderLine {
  lineId: string;
  kind: FoodItemKind;
  refId: string;
  name: string;
  unitPrice: number;
  quantity: number;
  /** Aclaración ("sin cebolla"). */
  note: string;
  inKitchen: boolean;
}

/** Línea que viaja al pedido guardado y a la comanda. */
export interface KitchenLine {
  name: string;
  quantity: number;
  note: string;
}

export interface PlacedOrder {
  saleId: string;
  saleNumber: string;
  orderNumber: number;
  orderDate: string;
  customerName: string;
  notes: string;
  createdAt: string;
  kitchen: KitchenLine[];
}

/** Pedido ya cobrado, para el historial del mostrador. */
export interface FoodHistoryOrder {
  id: string;
  saleId: string;
  orderNumber: number;
  orderDate: string;
  createdAt: string;
  customerName: string;
  notes: string;
  kitchen: KitchenLine[];
  /** La venta con sus líneas y pagos (null si no se pudo leer). */
  sale: Sale | null;
}
