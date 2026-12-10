import { describe, expect, it } from 'vitest';
import { findScannedItem } from './scanLookup';
import type { FoodCatalog, FoodProduct } from './types';

const product = (id: string, over: Partial<FoodProduct> = {}): FoodProduct => ({
  id, name: id, sku: id.toUpperCase(), barcode: '', price: 100, stock: 5, isActive: true, tracksStock: true, foodOnly: false, ...over,
});

const catalog = (products: FoodProduct[]): FoodCatalog => ({
  products,
  combos: [{ id: 'c1', name: 'Placer + alfajor', price: 1500, inKitchen: true, isActive: true,
    items: [{ productId: 'placer', quantity: 1 }, { productId: 'alfajor', quantity: 1 }] }],
  groups: [], buttons: [], kitchenProductIds: new Set(['placer']),
});

const base = [product('placer', { barcode: '7790001' }), product('alfajor', { name: 'Alfajor Guaymallén' })];

describe('findScannedItem', () => {
  it('encuentra por código de barras aunque el producto no tenga botón', () => {
    const r = findScannedItem(catalog(base), ' 7790001 ', false);
    expect(r).toEqual({ ok: true, item: expect.objectContaining({ kind: 'product', id: 'placer', inKitchen: false }) });
  });
  it('con comanda de cocina respeta lo que va a cocina', () => {
    const r = findScannedItem(catalog(base), '7790001', true);
    expect(r.ok && r.item.inKitchen).toBe(true);
  });
  it('encuentra por SKU y por nombre exacto, sin importar mayúsculas ni tildes', () => {
    expect(findScannedItem(catalog(base), 'placer', false)).toMatchObject({ ok: true, item: { id: 'placer' } });
    expect(findScannedItem(catalog(base), 'alfajor guaymallen', false)).toMatchObject({ ok: true, item: { id: 'alfajor' } });
  });
  it('encuentra un combo por su nombre', () => {
    expect(findScannedItem(catalog(base), 'placer + ALFAJOR', false)).toMatchObject({ ok: true, item: { kind: 'combo', id: 'c1', inKitchen: false } });
  });
  it('avisa si no existe, si está desactivado o si no hay stock', () => {
    expect(findScannedItem(catalog(base), '000', false)).toEqual({ ok: false, message: 'No hay ningún producto con el código "000".' });
    expect(findScannedItem(catalog([product('placer', { barcode: '1', isActive: false })]), '1', false).ok).toBe(false);
    expect(findScannedItem(catalog([product('placer', { barcode: '1', stock: 0 })]), '1', false)).toEqual({ ok: false, message: '"placer" no tiene stock.' });
  });
  it('una promo que no controla stock se vende aunque figure en 0', () => {
    expect(findScannedItem(catalog([product('promo', { barcode: '9', stock: 0, tracksStock: false })]), '9', false).ok).toBe(true);
  });
  it('con un código repetido usa el único activo; si hay dos activos avisa', () => {
    const dup = [product('a', { barcode: '5', isActive: false }), product('b', { barcode: '5' })];
    expect(findScannedItem(catalog(dup), '5', false)).toMatchObject({ ok: true, item: { id: 'b' } });
    const both = [product('a', { barcode: '5' }), product('b', { barcode: '5' })];
    expect(findScannedItem(catalog(both), '5', false).ok).toBe(false);
  });
});
