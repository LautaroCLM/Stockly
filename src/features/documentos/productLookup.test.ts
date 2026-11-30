import { describe, expect, it } from 'vitest';
import type { Product } from '@/features/inventario/types';
import { findProductByText } from './productLookup';

const product = (id: string, name: string, sku: string, barcode = ''): Product => ({ id, name, sku, barcode } as Product);
const PRODUCTS = [
  product('1', 'Taladro Percutor', 'TAL-01', '7791234500011'),
  product('2', 'Alfajor', 'ALF', ''),
  product('3', 'Alfajor', 'ALF2', ''),
];

describe('findProductByText', () => {
  it('encuentra por código de barras', () => {
    expect(findProductByText(PRODUCTS, '7791234500011')?.id).toBe('1');
  });
  it('encuentra por SKU sin importar mayúsculas', () => {
    expect(findProductByText(PRODUCTS, ' tal-01 ')?.id).toBe('1');
  });
  it('encuentra por nombre sin importar tildes', () => {
    expect(findProductByText(PRODUCTS, 'taladro percutór')?.id).toBe('1');
  });
  it('si el texto es ambiguo o parcial no elige ninguno', () => {
    expect(findProductByText(PRODUCTS, 'alfajor')).toBeNull();
    expect(findProductByText(PRODUCTS, 'tala')).toBeNull();
    expect(findProductByText(PRODUCTS, '')).toBeNull();
  });
});
