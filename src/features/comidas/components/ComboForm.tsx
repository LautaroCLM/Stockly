import React, { useMemo, useState } from 'react';
import { NumberField } from '@/components/ui/NumberField';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';
import { parseHundredths, fromHundredths } from '@/lib/decimal';
import { formatCurrencyInput } from '@/features/documentos/formatInput';
import { saveCombo } from '../api/foodWriteApi';
import type { FoodActions } from '../hooks/useFoodActions';
import type { FoodCatalog, FoodCombo, FoodComboItem } from '../types';
import { ItemSearch } from './ItemSearch';

interface Props {
  companyId: string;
  catalog: FoodCatalog;
  actions: FoodActions;
  /** Combo a editar; sin él, se crea uno nuevo. */
  combo?: FoodCombo;
  onClose: () => void;
}

/** Combo: nombre, precio propio y los productos del inventario que descuenta al venderse. */
export const ComboForm: React.FC<Props> = ({ companyId, catalog, actions, combo, onClose }) => {
  const [name, setName] = useState(combo?.name ?? '');
  const [price, setPrice] = useState(combo ? formatCurrencyInput(combo.price) : '');
  const [inKitchen, setInKitchen] = useState(combo?.inKitchen ?? false);
  const [isActive, setIsActive] = useState(combo?.isActive ?? true);
  const [items, setItems] = useState<FoodComboItem[]>(combo?.items ?? []);
  const [error, setError] = useState<string | null>(null);

  const byId = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog.products]);
  const options = useMemo(() => catalog.products
    .filter((p) => p.isActive && !p.foodOnly && !items.some((i) => i.productId === p.id))
    .map((p) => ({ key: p.id, label: p.name, hint: p.sku })), [catalog.products, items]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cents = parseHundredths(price);
    if (!name.trim()) return setError('Escribí el nombre del combo.');
    if (cents === null) return setError('El precio no es válido.');
    if (items.length === 0) return setError('Agregá al menos un producto al combo.');
    if (items.some((i) => !(i.quantity > 0))) return setError('Cada producto necesita una cantidad mayor a 0.');
    setError(null);
    const ok = await actions.run(
      () => saveCombo({ companyId, id: combo?.id, name, price: fromHundredths(cents), inKitchen, isActive, items }),
      combo ? 'Combo guardado' : 'Combo creado'
    );
    if (ok) onClose();
  };

  return (
    <form onSubmit={(e) => void submit(e)} className="rounded-xl border border-primary/40 bg-surface p-4 space-y-3">
      <div className="grid sm:grid-cols-[1fr_140px] gap-2">
        <input type="text" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} aria-label="Nombre del combo" placeholder="Nombre (ej. Placer + alfajor)" className={CASH_FIELD_CLASS} />
        <input type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Precio del combo" placeholder="Precio $" className={CASH_FIELD_CLASS} />
      </div>
      <ul className="space-y-1.5">
        {items.map((i) => (
          <li key={i.productId} className="flex items-center gap-2 text-sm">
            <span className="flex-1 truncate text-text-primary">{byId.get(i.productId)?.name ?? 'Producto eliminado'}</span>
            <NumberField value={i.quantity} min={1} integer aria-label={`Cantidad de ${byId.get(i.productId)?.name ?? 'producto'}`}
              onCommit={(q) => setItems((l) => l.map((x) => x.productId === i.productId ? { ...x, quantity: q } : x))}
              className={`${CASH_FIELD_CLASS} !w-20`} />
            <button type="button" aria-label="Quitar del combo" className="p-1 text-text-muted hover:text-danger" onClick={() => setItems((l) => l.filter((x) => x.productId !== i.productId))}><X size={14} /></button>
          </li>
        ))}
      </ul>
      <ItemSearch options={options} label="Agregar un producto al combo" placeholder="Agregar un producto del inventario…"
        onPick={(id) => setItems((l) => [...l, { productId: id, quantity: 1 }])} />
      <div className="flex flex-wrap items-center gap-4 text-xs text-text-secondary">
        <label className="flex items-center gap-2"><Switch checked={inKitchen} label="Se prepara en cocina" onChange={setInKitchen} />Se prepara en cocina</label>
        {combo && <label className="flex items-center gap-2"><Switch checked={isActive} label="Combo activo" onChange={setIsActive} />Activo</label>}
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      <div className="flex justify-end gap-2">
        <Button type="button" variant="secondary" onClick={onClose}>Cancelar</Button>
        <Button type="submit" disabled={actions.isBusy}>{combo ? 'Guardar combo' : 'Crear combo'}</Button>
      </div>
    </form>
  );
};
