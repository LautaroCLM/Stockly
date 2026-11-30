import React, { useState } from 'react';
import { ChefHat, Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Switch } from '@/components/ui/Switch';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';
import { fromHundredths, parseHundredths } from '@/lib/decimal';
import { formatCurrencyInput } from '@/features/documentos/formatInput';
import { createFoodProduct, setKitchenProduct, updateFoodProduct } from '../api/foodWriteApi';
import type { FoodActions } from '../hooks/useFoodActions';
import type { FoodCatalog, FoodProduct } from '../types';

interface Props {
  companyId: string;
  catalog: FoodCatalog;
  actions: FoodActions;
}

/** Fila de una promo de cocina: nombre y precio editables, cocina y activa. */
const PromoRow: React.FC<{ promo: FoodProduct; companyId: string; inKitchen: boolean; actions: FoodActions }> = ({ promo, companyId, inKitchen, actions }) => {
  const [name, setName] = useState(promo.name);
  const [price, setPrice] = useState(formatCurrencyInput(promo.price));
  const cents = parseHundredths(price);
  const dirty = name.trim() !== promo.name || (cents !== null && fromHundredths(cents) !== promo.price);
  return (
    <li className={`rounded-xl border border-border bg-surface p-3 flex flex-wrap items-center gap-3 ${promo.isActive ? '' : 'opacity-60'}`}>
      <input type="text" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} aria-label={`Nombre de ${promo.name}`} className={`${CASH_FIELD_CLASS} flex-1 min-w-40`} />
      <input type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} aria-label={`Precio de ${promo.name}`} className={`${CASH_FIELD_CLASS} !w-28`} />
      <label className="flex items-center gap-1.5 text-[11px] text-text-muted"><ChefHat size={13} />Cocina
        <Switch checked={inKitchen} disabled={actions.isBusy} label={`${promo.name} se prepara en cocina`} onChange={(on) => void actions.run(() => setKitchenProduct(companyId, promo.id, on))} />
      </label>
      <label className="flex items-center gap-1.5 text-[11px] text-text-muted">Activa
        <Switch checked={promo.isActive} disabled={actions.isBusy} label={`${promo.name} activa`}
          onChange={(on) => void actions.run(() => updateFoodProduct(companyId, promo.id, promo.name, promo.price, on))} />
      </label>
      {dirty && (
        <Button size="sm" disabled={actions.isBusy || cents === null || !name.trim()}
          onClick={() => cents !== null && void actions.run(() => updateFoodProduct(companyId, promo.id, name, fromHundredths(cents), promo.isActive), 'Promo guardada')}>Guardar</Button>
      )}
    </li>
  );
};

/** Promos de cocina ("promo asado"): productos que no controlan stock y solo se venden en este módulo. */
export const PromosEditor: React.FC<Props> = ({ companyId, catalog, actions }) => {
  const [name, setName] = useState('');
  const [price, setPrice] = useState('');
  const [inKitchen, setInKitchen] = useState(true);
  const promos = catalog.products.filter((p) => p.foodOnly);
  const cents = parseHundredths(price);

  const create = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || cents === null) return;
    if (await actions.run(() => createFoodProduct(companyId, name.trim(), fromHundredths(cents), inKitchen), 'Promo creada')) { setName(''); setPrice(''); }
  };

  return (
    <section aria-labelledby="food-promos" className="space-y-3">
      <div>
        <h2 id="food-promos" className="text-sm font-bold text-text-primary">Promos de cocina</h2>
        <p className="text-xs text-text-muted">Lo que se cocina a pedido, como "Promo asado": se vende solo desde acá y no lleva control de stock.</p>
      </div>
      <ul className="space-y-2">
        {promos.map((p) => <PromoRow key={`${p.id}-${p.name}-${p.price}`} promo={p} companyId={companyId} inKitchen={catalog.kitchenProductIds.has(p.id)} actions={actions} />)}
      </ul>
      <form onSubmit={(e) => void create(e)} className="flex flex-wrap items-center gap-2">
        <input type="text" value={name} maxLength={100} onChange={(e) => setName(e.target.value)} aria-label="Nombre de la nueva promo" placeholder="Nueva promo (ej. Promo asado)" className={`${CASH_FIELD_CLASS} flex-1 min-w-48`} />
        <input type="text" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Precio de la nueva promo" placeholder="Precio $" className={`${CASH_FIELD_CLASS} !w-28`} />
        <label className="flex items-center gap-1.5 text-[11px] text-text-muted"><ChefHat size={13} />Cocina
          <Switch checked={inKitchen} label="La nueva promo se prepara en cocina" onChange={setInKitchen} /></label>
        <Button type="submit" disabled={!name.trim() || cents === null || actions.isBusy}><Plus size={14} /><span>Crear promo</span></Button>
      </form>
    </section>
  );
};
