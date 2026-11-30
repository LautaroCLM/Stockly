import React, { useMemo, useState } from 'react';
import { ChefHat, Package, Trash2, Utensils } from 'lucide-react';
import { Switch } from '@/components/ui/Switch';
import { MoveButtons } from '@/features/preferencias/components/MoveButtons';
import { addButton, deleteGroup, removeButton, renameGroup, saveButtonOrder, saveCombo, setKitchenProduct } from '../api/foodWriteApi';
import type { FoodActions } from '../hooks/useFoodActions';
import { moveId } from '../reorder';
import type { FoodButton, FoodCatalog, FoodGroup } from '../types';
import { ItemSearch, type ItemOption } from './ItemSearch';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';

interface Props {
  companyId: string;
  group: FoodGroup;
  catalog: FoodCatalog;
  actions: FoodActions;
  canUp: boolean;
  canDown: boolean;
  onMove: (direction: 'up' | 'down') => void;
}

/** Un grupo: su nombre, los botones que vende (con orden y "se prepara en cocina") y el buscador para agregar más. */
export const GroupCard: React.FC<Props> = ({ companyId, group, catalog, actions, canUp, canDown, onMove }) => {
  const [name, setName] = useState(group.name);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const buttons = useMemo(() => catalog.buttons.filter((b) => b.groupId === group.id).sort((a, b) => a.position - b.position), [catalog.buttons, group.id]);
  const products = useMemo(() => new Map(catalog.products.map((p) => [p.id, p])), [catalog.products]);
  const combos = useMemo(() => new Map(catalog.combos.map((c) => [c.id, c])), [catalog.combos]);

  const options = useMemo<ItemOption[]>(() => {
    const used = new Set(buttons.map((b) => b.productId ?? b.comboId));
    return [
      ...catalog.combos.filter((c) => c.isActive && !used.has(c.id)).map((c) => ({ key: `combo:${c.id}`, label: c.name, hint: 'Combo' })),
      ...catalog.products.filter((p) => p.isActive && !used.has(p.id)).map((p) => ({ key: `product:${p.id}`, label: p.name, hint: p.foodOnly ? 'Promo de cocina' : p.sku })),
    ];
  }, [catalog, buttons]);

  const describe = (b: FoodButton) => {
    const p = b.productId ? products.get(b.productId) : undefined;
    const c = b.comboId ? combos.get(b.comboId) : undefined;
    if (p) return { label: p.name, Icon: p.foodOnly ? Utensils : Package, inKitchen: catalog.kitchenProductIds.has(p.id), toggle: () => setKitchenProduct(companyId, p.id, !catalog.kitchenProductIds.has(p.id)) };
    if (c) return { label: c.name, Icon: Utensils, inKitchen: c.inKitchen, toggle: () => saveCombo({ companyId, id: c.id, name: c.name, price: c.price, inKitchen: !c.inKitchen, isActive: c.isActive, items: c.items }) };
    return { label: 'Ya no existe', Icon: Package, inKitchen: false, toggle: async () => undefined };
  };

  const pick = (key: string) => {
    const [kind, id] = key.split(':');
    void actions.run(() => addButton(companyId, group.id, kind === 'combo' ? { comboId: id } : { productId: id }, buttons.length));
  };

  const moveButton = (id: string, direction: 'up' | 'down') => {
    const next = moveId(buttons.map((b) => b.id), id, direction);
    if (next) void actions.run(() => saveButtonOrder(companyId, next));
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 space-y-3">
      <div className="flex items-center gap-2">
        <input type="text" value={name} maxLength={40} aria-label="Nombre del grupo" className={`${CASH_FIELD_CLASS} flex-1 font-semibold`}
          onChange={(e) => setName(e.target.value)}
          onBlur={() => { if (name.trim() && name.trim() !== group.name) void actions.run(() => renameGroup(companyId, group.id, name)); else setName(group.name); }} />
        <MoveButtons label={`el grupo ${group.name}`} canUp={canUp} canDown={canDown} disabled={actions.isBusy} onMove={onMove} />
        <button type="button" aria-label={confirmDelete ? `Confirmar: borrar el grupo ${group.name}` : `Borrar el grupo ${group.name}`} disabled={actions.isBusy}
          onClick={() => confirmDelete ? void actions.run(() => deleteGroup(companyId, group.id), 'Grupo borrado') : setConfirmDelete(true)}
          onBlur={() => setConfirmDelete(false)}
          className={`p-1.5 rounded-md text-xs flex items-center gap-1 ${confirmDelete ? 'bg-danger/15 text-danger' : 'text-text-muted hover:text-danger'}`}>
          <Trash2 size={14} />{confirmDelete && <span>¿Borrar?</span>}
        </button>
      </div>

      <ul className="divide-y divide-border/60">
        {buttons.length === 0 && <li className="py-3 text-xs text-text-muted">Este grupo no tiene botones. Buscá abajo un producto o combo para agregarlo.</li>}
        {buttons.map((b, i) => {
          const d = describe(b);
          return (
            <li key={b.id} className="py-2 flex items-center gap-3">
              <d.Icon size={14} className="text-text-muted shrink-0" />
              <span className="flex-1 min-w-0 truncate text-sm text-text-primary">{d.label}</span>
              <label className="flex items-center gap-1.5 text-[11px] text-text-muted">
                <ChefHat size={13} />Cocina
                <Switch checked={d.inKitchen} disabled={actions.isBusy} label={`${d.label} se prepara en cocina`} onChange={() => void actions.run(d.toggle)} />
              </label>
              <MoveButtons label={d.label} canUp={i > 0} canDown={i < buttons.length - 1} disabled={actions.isBusy} onMove={(dir) => moveButton(b.id, dir)} />
              <button type="button" aria-label={`Quitar ${d.label} del grupo`} disabled={actions.isBusy} className="p-1.5 text-text-muted hover:text-danger text-xs"
                onClick={() => void actions.run(() => removeButton(companyId, b.id))}>Quitar</button>
            </li>
          );
        })}
      </ul>
      <ItemSearch options={options} label={`Agregar al grupo ${group.name}`} placeholder="Agregar un producto, combo o promo…" onPick={pick} disabled={actions.isBusy} />
    </section>
  );
};
