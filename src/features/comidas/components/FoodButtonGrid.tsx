import React from 'react';
import { ChefHat } from 'lucide-react';
import { formatCurrency } from '@/lib/formatters';
import type { FoodGroup, FoodSellable, OrderLine } from '../types';

interface Props {
  groups: FoodGroup[];
  activeGroupId: string;
  onSelectGroup: (id: string) => void;
  items: FoodSellable[];
  /** Líneas del pedido, para mostrar cuántas hay de cada botón. */
  lines: readonly OrderLine[];
  onAdd: (item: FoodSellable) => void;
}

/** Grupos arriba y botones grandes para tocar: la venta más rápida posible. */
export const FoodButtonGrid: React.FC<Props> = ({ groups, activeGroupId, onSelectGroup, items, lines, onAdd }) => (
  <div className="space-y-3 min-w-0">
    <div role="tablist" aria-label="Grupos" className="flex flex-wrap gap-2">
      {groups.map((g) => (
        <button key={g.id} type="button" role="tab" aria-selected={g.id === activeGroupId} onClick={() => onSelectGroup(g.id)}
          className={`px-4 h-10 rounded-xl text-sm font-semibold border transition-colors ${
            g.id === activeGroupId ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-text-secondary border-border hover:text-text-primary'}`}>
          {g.name}
        </button>
      ))}
    </div>
    <div className="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-4 gap-3">
      {items.map((item) => {
        const count = lines.filter((l) => l.kind === item.kind && l.refId === item.id).reduce((n, l) => n + l.quantity, 0);
        return (
          <button key={`${item.kind}:${item.id}`} type="button" disabled={item.outOfStock} onClick={() => onAdd(item)}
            aria-label={`Agregar ${item.name}, ${formatCurrency(item.price)}${item.outOfStock ? ', sin stock' : ''}`}
            className="relative min-h-[88px] p-3 rounded-xl border border-border bg-surface text-left flex flex-col justify-between gap-2 transition-all hover:border-primary/60 hover:bg-surface-2 active:scale-[0.98] disabled:opacity-40 disabled:pointer-events-none">
            <span className="text-sm font-semibold text-text-primary leading-snug line-clamp-2">{item.name}</span>
            <span className="flex items-center justify-between gap-2">
              <span className="text-sm font-bold text-primary tabular-nums">{formatCurrency(item.price)}</span>
              {item.outOfStock ? <span className="text-[10px] font-semibold text-danger">Sin stock</span>
                : item.inKitchen && <ChefHat size={14} className="text-text-muted" aria-label="Se prepara en cocina" />}
            </span>
            {count > 0 && (
              <span className="absolute -top-2 -right-2 min-w-6 h-6 px-1.5 rounded-full bg-primary text-white text-xs font-bold flex items-center justify-center tabular-nums shadow">{count}</span>
            )}
          </button>
        );
      })}
    </div>
  </div>
);
