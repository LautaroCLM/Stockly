import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatters';
import type { FoodActions } from '../hooks/useFoodActions';
import type { FoodCatalog } from '../types';
import { ComboForm } from './ComboForm';

interface Props {
  companyId: string;
  catalog: FoodCatalog;
  actions: FoodActions;
}

/** Combos armados con productos del inventario: cada venta descuenta cada componente y cobra el precio del combo. */
export const CombosEditor: React.FC<Props> = ({ companyId, catalog, actions }) => {
  // null: nada abierto; 'new': formulario de alta; id: combo en edición
  const [editing, setEditing] = useState<string | null>(null);
  const names = new Map(catalog.products.map((p) => [p.id, p.name]));

  return (
    <section aria-labelledby="food-combos" className="space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 id="food-combos" className="text-sm font-bold text-text-primary">Combos</h2>
          <p className="text-xs text-text-muted">Por ejemplo "Placer + alfajor": se cobra un precio y se descuenta 1 de cada uno del inventario.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setEditing('new')} disabled={editing === 'new'}><Plus size={13} /><span>Nuevo combo</span></Button>
      </div>

      {editing === 'new' && <ComboForm companyId={companyId} catalog={catalog} actions={actions} onClose={() => setEditing(null)} />}

      {catalog.combos.length === 0 && editing !== 'new' && (
        <p className="text-xs text-text-muted rounded-xl border border-dashed border-border p-4">Todavía no hay combos. Los productos sueltos y las promos de cocina se venden sin necesidad de armar uno.</p>
      )}

      <ul className="space-y-2">
        {catalog.combos.map((c) => editing === c.id ? (
          <li key={c.id}><ComboForm companyId={companyId} catalog={catalog} actions={actions} combo={c} onClose={() => setEditing(null)} /></li>
        ) : (
          <li key={c.id} className={`rounded-xl border border-border bg-surface p-3 flex items-center gap-3 ${c.isActive ? '' : 'opacity-60'}`}>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-text-primary truncate">{c.name}{!c.isActive && <span className="ml-2 text-[10px] text-text-muted">Desactivado</span>}</p>
              <p className="text-[11px] text-text-muted truncate">{c.items.map((i) => `${i.quantity} × ${names.get(i.productId) ?? '?'}`).join(' + ')}</p>
            </div>
            <span className="text-sm font-bold tabular-nums text-primary">{formatCurrency(c.price)}</span>
            <Button variant="ghost" size="sm" onClick={() => setEditing(c.id)}>Editar</Button>
          </li>
        ))}
      </ul>
    </section>
  );
};
