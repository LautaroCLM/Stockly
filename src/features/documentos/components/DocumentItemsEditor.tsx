import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';
import type { Product } from '@/features/inventario/types';
import { ProductSearchBox } from '@/features/inventario/components/ProductSearchBox';
import { findProductByText } from '../productLookup';
import { newItem } from '../documentForm';
import { formatCurrencyInput } from '../formatInput';
import type { DocType, ItemFormValues } from '../types';

interface DocumentItemsEditorProps {
  type: DocType;
  items: ItemFormValues[];
  products: Product[];
  showPrices: boolean;
  disabled: boolean;
  onChange: (items: ItemFormValues[]) => void;
}

const SEARCH_CLASS = `${CASH_FIELD_CLASS} !pl-9`;

/**
 * Líneas del documento: se busca un producto del inventario por nombre, SKU o código de barras
 * (igual que en Inventario: sugerencias al escribir, o Enter con el lector de códigos) o se escribe una descripción libre.
 */
export const DocumentItemsEditor: React.FC<DocumentItemsEditorProps> = ({ type, items, products, showPrices, disabled, onChange }) => {
  const active = products.filter((p) => p.isActive !== false);

  const update = (key: string, patch: Partial<ItemFormValues>) =>
    onChange(items.map((item) => (item.key === key ? { ...item, ...patch } : item)));

  const link = (item: ItemFormValues, match: Product) =>
    update(item.key, {
      description: match.name, productId: match.id,
      unitPrice: showPrices && item.unitPrice === '' ? formatCurrencyInput(match.salePrice) : item.unitPrice,
    });

  // Escribir el nombre exacto enlaza el producto; el SKU o el código se enlazan al elegirlos o con Enter,
  // para no pisar lo que se está tecleando ("A1" mientras se escribe "A10").
  const changeDescription = (item: ItemFormValues, text: string) => {
    const match = active.find((p) => p.name.toLowerCase() === text.trim().toLowerCase());
    if (match) link(item, match);
    else update(item.key, { description: text, productId: '' });
  };

  const resolve = (item: ItemFormValues, text: string) => {
    const match = findProductByText(active, text);
    if (match) link(item, match);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="font-semibold text-text-secondary">Ítems <span className="text-danger">*</span></span>
        <Button type="button" variant="secondary" size="sm" disabled={disabled || items.length >= 200}
          onClick={() => onChange([...items, newItem()])} className="gap-1.5">
          <Plus size={14} /><span>Agregar ítem</span>
        </Button>
      </div>

      <div className="space-y-2">
        {items.map((item, index) => (
          <div key={item.key} className="p-2.5 rounded-xl bg-surface-2/40 border border-border space-y-2">
            <div className="grid grid-cols-12 gap-2 items-end">
              <div className="col-span-12 sm:col-span-6">
                <ProductSearchBox value={item.description} products={active} ariaLabel={`Descripción del ítem ${index + 1}`}
                  placeholder="Nombre, SKU o código de barras, o una descripción libre" inputClassName={SEARCH_CLASS}
                  onChange={(text) => !disabled && changeDescription(item, text.slice(0, 200))}
                  onPick={(text) => !disabled && resolve(item, text)} onSubmit={() => !disabled && resolve(item, item.description)} />
              </div>
              <div className={showPrices ? 'col-span-4 sm:col-span-2' : 'col-span-10 sm:col-span-5'}>
                <input aria-label={`Cantidad del ítem ${index + 1}`} inputMode="decimal" value={item.quantity} disabled={disabled}
                  placeholder="Cant." onChange={(e) => update(item.key, { quantity: e.target.value })} className={CASH_FIELD_CLASS} />
              </div>
              {showPrices && (
                <div className="col-span-7 sm:col-span-3">
                  <input aria-label={`Precio unitario del ítem ${index + 1}`} inputMode="decimal" value={item.unitPrice} disabled={disabled}
                    placeholder="Precio unit." onChange={(e) => update(item.key, { unitPrice: e.target.value })} className={CASH_FIELD_CLASS} />
                </div>
              )}
              <div className="col-span-1 flex justify-end">
                <button type="button" aria-label={`Quitar el ítem ${index + 1}`} disabled={disabled || items.length === 1}
                  onClick={() => onChange(items.filter((i) => i.key !== item.key))}
                  className="p-2 rounded-lg text-text-muted hover:text-danger hover:bg-danger/10 disabled:opacity-30">
                  <Trash2 size={15} />
                </button>
              </div>
            </div>
            {type === 'garantia' && (
              <input aria-label={`Número de serie del ítem ${index + 1}`} value={item.serialNumber} disabled={disabled} maxLength={80}
                placeholder="Número de serie (opcional)" onChange={(e) => update(item.key, { serialNumber: e.target.value })}
                className={CASH_FIELD_CLASS} />
            )}
          </div>
        ))}
      </div>
    </div>
  );
};
