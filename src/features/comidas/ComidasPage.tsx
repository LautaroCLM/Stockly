import React, { useState } from 'react';
import { Loader2, Settings2, UtensilsCrossed } from 'lucide-react';
import type { Company } from '@/types';
import type { Customer } from '@/features/clientes/types';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { useFoodCatalog } from './hooks/useFoodCatalog';
import { FoodConfig } from './components/FoodConfig';
import { FoodCounter } from './components/FoodCounter';

interface Props {
  company: Company;
  canView: boolean;
  /** Puede vender y armar grupos, combos y promos. */
  canOperate: boolean;
  customers: Customer[];
  /** Tras una venta: recarga el catálogo del inventario (el stock cambió). */
  onStockChanged: () => void;
}

type Tab = 'counter' | 'config';

const TAB = 'px-4 h-9 rounded-lg text-xs font-semibold flex items-center gap-2 border transition-colors';

/** Comidas y Mostrador: venta rápida con botones agrupados y comanda a cocina; y su configuración. */
export const ComidasPage: React.FC<Props> = ({ company, canView, canOperate, customers, onStockChanged }) => {
  const { catalog, isLoading, error, reload } = useFoodCatalog(company.id, canView);
  const [tab, setTab] = useState<Tab>('counter');

  const reloadAll = async () => { await reload(); };
  const onSold = () => { void reload(); onStockChanged(); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center shrink-0">
            <UtensilsCrossed size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-primary">Comidas y Mostrador</h1>
            <p className="text-xs text-text-muted">Vendé rápido, cobrá y mandá el pedido a cocina.</p>
          </div>
        </div>
        {canOperate && (
          <div role="tablist" aria-label="Sección" className="flex gap-2">
            <button type="button" role="tab" aria-selected={tab === 'counter'} onClick={() => setTab('counter')}
              className={`${TAB} ${tab === 'counter' ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-text-secondary border-border'}`}>
              <UtensilsCrossed size={14} />Mostrador
            </button>
            <button type="button" role="tab" aria-selected={tab === 'config'} onClick={() => setTab('config')}
              className={`${TAB} ${tab === 'config' ? 'bg-primary text-white border-primary' : 'bg-surface-2 text-text-secondary border-border'}`}>
              <Settings2 size={14} />Configuración
            </button>
          </div>
        )}
      </div>

      {isLoading && !catalog ? (
        <p className="py-16 text-center text-sm text-text-muted"><Loader2 size={16} className="inline animate-spin mr-2" />Cargando comidas…</p>
      ) : !catalog ? (
        <EmptyGuide guide="comidas" error={error ?? true} onRetry={() => void reload()} />
      ) : tab === 'config' && canOperate ? (
        <FoodConfig companyId={company.id} catalog={catalog} reload={reloadAll} />
      ) : (
        <FoodCounter company={company} catalog={catalog} customers={customers} canConfigure={canOperate}
          onConfigure={() => setTab('config')} onSold={onSold} />
      )}
      {error && catalog && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
};
