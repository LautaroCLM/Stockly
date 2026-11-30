import React, { useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';
import { createGroup, saveGroupOrder } from '../api/foodWriteApi';
import type { FoodActions } from '../hooks/useFoodActions';
import { moveId } from '../reorder';
import type { FoodCatalog } from '../types';
import { GroupCard } from './GroupCard';

interface Props {
  companyId: string;
  catalog: FoodCatalog;
  actions: FoodActions;
}

/** Grupos de la pantalla de ventas ("Parrilla", "Snacks", "Bebidas"): cada uno con los botones que vende. */
export const GroupsEditor: React.FC<Props> = ({ companyId, catalog, actions }) => {
  const [name, setName] = useState('');
  const groups = [...catalog.groups].sort((a, b) => a.position - b.position);

  const add = async () => {
    if (!name.trim()) return;
    if (await actions.run(() => createGroup(companyId, name, groups.length), 'Grupo creado')) setName('');
  };

  const move = (id: string, direction: 'up' | 'down') => {
    const next = moveId(groups.map((g) => g.id), id, direction);
    if (next) void actions.run(() => saveGroupOrder(companyId, next));
  };

  return (
    <section aria-labelledby="food-groups" className="space-y-3">
      <div>
        <h2 id="food-groups" className="text-sm font-bold text-text-primary">Grupos y botones</h2>
        <p className="text-xs text-text-muted">Cada grupo es una pestaña de la pantalla de ventas. Elegí qué vende y en qué orden. "Cocina" marca lo que sale en la comanda.</p>
      </div>
      {groups.map((g, i) => (
        <GroupCard key={g.id} companyId={companyId} group={g} catalog={catalog} actions={actions}
          canUp={i > 0} canDown={i < groups.length - 1} onMove={(dir) => move(g.id, dir)} />
      ))}
      <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void add(); }}>
        <input type="text" value={name} maxLength={40} onChange={(e) => setName(e.target.value)} aria-label="Nombre del nuevo grupo"
          placeholder="Nuevo grupo (ej. Parrilla)" className={`${CASH_FIELD_CLASS} flex-1`} />
        <Button type="submit" disabled={!name.trim() || actions.isBusy}><Plus size={14} /><span>Crear grupo</span></Button>
      </form>
    </section>
  );
};
