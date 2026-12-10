import React, { useState } from 'react';
import { History, Loader2, ScanBarcode, Settings2, UtensilsCrossed } from 'lucide-react';
import type { Company } from '@/types';
import type { Customer } from '@/features/clientes/types';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { useFoodCatalog } from './hooks/useFoodCatalog';
import { FoodConfig } from './components/FoodConfig';
import { FoodCounter } from './components/FoodCounter';
import { FoodHistory } from './components/FoodHistory';

interface Props {
  company: Company;
  canView: boolean;
  /** Puede vender y armar grupos, combos y promos. */
  canOperate: boolean;
  customers: Customer[];
  /** Tras una venta: recarga el catálogo del inventario (el stock cambió). */
  onStockChanged: () => void;
}

type Tab = 'counter' | 'history' | 'config';

const TAB = 'px-4 h-9 rounded-lg text-xs font-semibold flex items-center gap-2 border transition-colors';
const active = 'bg-primary text-white border-primary';
const idle = 'bg-surface-2 text-text-secondary border-border';

/** Comidas y Mostrador: venta rápida con lector y botones agrupados, con o sin comanda a cocina; y su configuración. */
export const ComidasPage: React.FC<Props> = ({ company, canView, canOperate, customers, onStockChanged }) => {
  const { catalog, isLoading, error, reload } = useFoodCatalog(company.id, canView);
  // Quien solo puede ver entra directo al historial: el mostrador y la configuración son para quien opera
  const [tab, setTab] = useState<Tab>(canOperate ? 'counter' : 'history');

  const kitchen = company.foodKitchenEnabled !== false;
  const reloadAll = async () => { await reload(); };
  const onSold = () => { void reload(); onStockChanged(); };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center shrink-0">
            {kitchen ? <UtensilsCrossed size={20} className="text-primary" /> : <ScanBarcode size={20} className="text-primary" />}
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-primary">{kitchen ? 'Comidas y Mostrador' : 'Mostrador'}</h1>
            <p className="text-xs text-text-muted">{kitchen ? 'Vendé rápido, cobrá y mandá el pedido a cocina.' : 'Escaneá o tocá un botón, cobrá y listo.'}</p>
          </div>
        </div>
        <div role="tablist" aria-label="Sección" className="flex gap-2">
          <button type="button" role="tab" aria-selected={tab === 'history'} onClick={() => setTab('history')}
            className={`${TAB} ${tab === 'history' ? active : 'bg-primary/15 text-primary border-primary/40 hover:bg-primary/25'}`}>
            <History size={14} />Historial de ventas
          </button>
          {canOperate && (
            <>
              <button type="button" role="tab" aria-selected={tab === 'counter'} onClick={() => setTab('counter')} className={`${TAB} ${tab === 'counter' ? active : idle}`}>
                {kitchen ? <UtensilsCrossed size={14} /> : <ScanBarcode size={14} />}Mostrador
              </button>
              <button type="button" role="tab" aria-selected={tab === 'config'} onClick={() => setTab('config')} className={`${TAB} ${tab === 'config' ? active : idle}`}>
                <Settings2 size={14} />Configuración
              </button>
            </>
          )}
        </div>
      </div>

      {tab === 'history' && !kitchen && (
        <p className="rounded-xl border border-border bg-surface-2 p-3 text-xs text-text-secondary">
          Sin comanda de cocina, las ventas del mostrador son ventas comunes: las ves en <strong>Ventas</strong>, junto con las demás.
          Acá quedan solo los pedidos de cocina.
        </p>
      )}
      {tab === 'history' && <FoodHistory company={company} onBackToCounter={canOperate ? () => setTab('counter') : undefined} />}
      {tab !== 'history' && (isLoading && !catalog ? (
        <p className="py-16 text-center text-sm text-text-muted"><Loader2 size={16} className="inline animate-spin mr-2" />Cargando mostrador…</p>
      ) : !catalog ? (
        <EmptyGuide guide="comidas" error={error ?? true} onRetry={() => void reload()} />
      ) : tab === 'config' && canOperate ? (
        <FoodConfig company={company} catalog={catalog} reload={reloadAll} />
      ) : null)}
      {/* El mostrador queda montado aunque se mire otra pestaña: el pedido en armado no se pierde */}
      {catalog && canOperate && (
        <div hidden={tab !== 'counter'}>
          <FoodCounter company={company} catalog={catalog} customers={customers} canConfigure={canOperate}
            onConfigure={() => setTab('config')} onSold={onSold} />
        </div>
      )}
      {error && catalog && <p role="alert" className="text-xs text-danger">{error}</p>}
    </div>
  );
};
