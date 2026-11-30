import React from 'react';
import { Product } from '../types';
import { StockBadge } from './StockBadge';
import { formatCurrency } from '@/lib/formatters';
import { CartIndicator, ProductRowActions } from './ProductRowActions';
import { isMinusKey, isPlusKey } from '../saleShortcuts';
import { NextExpiry, WarehouseStock } from './ProductRowExtras';

interface ProductTableRowProps {
  product: Product;
  quantityInCart: number;
  isSelected?: boolean;
  onAddToCart: (product: Product) => void;
  /** Quita una unidad del carrito (tecla −). */
  onRemoveOne?: (product: Product) => void;
  onSelectRow?: () => void;
  onEdit?: (product: Product) => void;
  onAdjustStock?: (product: Product) => void;
  onDeactivate?: (product: Product) => void;
  onReactivate?: (product: Product) => void;
}

export const ProductTableRow: React.FC<ProductTableRowProps> = ({
  product,
  quantityInCart,
  isSelected,
  onAddToCart,
  onRemoveOne,
  onSelectRow,
  onEdit,
  onAdjustStock,
  onDeactivate,
  onReactivate,
}) => {
  const isInCart = quantityInCart > 0;
  const isInactive = product.isActive === false;

  // Teclado en la fila: Enter o + agregan una unidad, − quita una, flechas pasan de fila
  function handleKeyDown(e: React.KeyboardEvent<HTMLTableRowElement>) {
    if (e.target !== e.currentTarget) return;
    if (e.key === 'Enter' || isPlusKey(e)) {
      e.preventDefault();
      if (!isInactive) onAddToCart(product);
    } else if (isMinusKey(e)) {
      e.preventDefault();
      if (quantityInCart > 0) onRemoveOne?.(product);
    } else if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const sibling = e.key === 'ArrowDown' ? e.currentTarget.nextElementSibling : e.currentTarget.previousElementSibling;
      if (sibling instanceof HTMLElement) sibling.focus();
    }
  }

  return (
    <tr
      tabIndex={0}
      onKeyDown={handleKeyDown}
      onClick={onSelectRow}
      onFocus={onSelectRow}
      data-product-row
      className={`border-b border-border/60 transition-colors group cursor-pointer focus:outline-none focus:bg-primary/5 ${
        isInactive
          ? 'bg-surface-2/20 text-text-secondary opacity-75 hover:opacity-95'
          : isSelected
          ? 'bg-primary/10'
          : 'hover:bg-surface-2/60'
      }`}
    >
      {/* Product SKU and Barcode */}
      <td className="py-2.5 px-4">
        <div className="flex flex-col">
          <span className="font-mono text-xs font-semibold text-text-primary tracking-tight">
            {product.sku}
          </span>
          <span className="font-mono text-[10px] text-text-muted">
            {product.barcode}
          </span>
        </div>
      </td>

      {/* Product Name & Category */}
      <td className="py-2.5 px-3">
        <div className="flex flex-col min-w-0 max-w-sm">
          <div className="flex items-center gap-1.5">
            <span
              className={`text-xs font-medium line-clamp-1 ${
                isInactive
                  ? 'text-text-muted line-through'
                  : 'text-text-primary group-hover:text-primary-light transition-colors'
              }`}
            >
              {product.name}
            </span>
            {isInactive && (
              <span className="inline-flex items-center text-[10px] font-semibold text-amber-400/90 bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.2 rounded shrink-0">
                Inactivo
              </span>
            )}
          </div>
          <span className="text-[11px] text-text-muted">
            {product.category}
          </span>
          <NextExpiry productId={product.id} />
        </div>
      </td>

      {/* Unit Sale Price */}
      <td className="py-2.5 px-3 text-right tabular-nums">
        <span className="text-xs font-bold text-text-primary">
          {formatCurrency(product.salePrice)}
        </span>
      </td>

      {/* Stock Level */}
      <td className="py-2.5 px-3 text-right">
        <StockBadge product={product} />
        <WarehouseStock productId={product.id} unit={product.unit} />
      </td>

      {/* Cart Indicator */}
      <td className="py-2.5 px-3 text-center whitespace-nowrap">
        <CartIndicator quantity={quantityInCart} isInactive={isInactive} />
      </td>

      {/* Action Buttons */}
      <td className="py-2.5 px-4 text-right">
        <ProductRowActions product={product} isInCart={isInCart} quantityInCart={quantityInCart} onAddToCart={onAddToCart} onEdit={onEdit}
          onAdjustStock={onAdjustStock} onDeactivate={onDeactivate} onReactivate={onReactivate} />
      </td>
    </tr>
  );
};
