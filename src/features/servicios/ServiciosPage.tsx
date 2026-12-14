import React, { useMemo, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { BarChart3, CalendarClock, ClipboardList, Plus, RotateCcw, Search, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ListState } from '@/components/shared/FormParts';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { formatCurrency } from '@/lib/formatters';
import { localDateInputValue } from '@/lib/localDate';
import { useLiveList } from '@/hooks/useLiveList';
import type { Company } from '@/types';
import { fetchServiceOrders, saveServiceOrder, voidServiceOrder } from './api/serviceOrdersApi';
import { KIND_CONFIG } from './kindConfig';
import { collectionStatus, matchesSearch, orderBalance } from './serviceMath';
import { COLLECTION_STATUS_LABELS } from './types';
import type { CollectionStatus, ServiceKind, ServiceOrder } from './types';
import { OrderFormModal } from './components/OrderFormModal';
import { OrderPaymentsModal } from './components/OrderPaymentsModal';
import { OrdersTable } from './components/OrdersTable';
import { ReasonModal } from './components/ReasonModal';
import { ServiceStatsTab } from './components/ServiceStatsTab';
import { UpcomingTab } from './components/UpcomingTab';

interface ServiciosPageProps {
  company: Company;
  kind: ServiceKind;
  canView: boolean;
  canOperate: boolean;
}

type Tab = 'orders' | 'upcoming' | 'stats';
type StatusFilter = 'all' | CollectionStatus;
const TABLES = ['service_orders', 'service_order_payments'] as const;
const FIELD = 'h-10 px-3 text-xs bg-surface-2 border border-border rounded-lg text-text-primary focus:outline-none focus:border-primary';

/** Atmosférico o Municipio: registros propios con cobros, próximos cobros y estadísticas. */
export const ServiciosPage: React.FC<ServiciosPageProps> = ({ company, kind, canView, canOperate }) => {
  const config = KIND_CONFIG[kind];
  const today = localDateInputValue();
  const list = useLiveList(`${company.id}|${kind}`, canView, () => fetchServiceOrders(company.id, kind), TABLES,
    `No se pudieron cargar los ${config.itemPlural}.`);
  const [tab, setTab] = useState<Tab>('orders');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState<StatusFilter>('all');
  const [editing, setEditing] = useState<ServiceOrder | null | undefined>(undefined);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [voiding, setVoiding] = useState<ServiceOrder | null>(null);

  const orders = useMemo(() => list.rows ?? [], [list.rows]);
  const filtered = orders.filter((o) => (status === 'all' || collectionStatus(o) === status) && matchesSearch(o, search));
  const paying = orders.find((o) => o.id === payingId) ?? null;
  const pendingTotal = orders.reduce((acc, o) => acc + orderBalance(o), 0);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center gap-2 text-text-muted">
        <ShieldAlert size={32} className="text-warning" />
        <p className="text-sm font-semibold text-text-primary">No tenés acceso a este módulo. Pedile acceso al administrador.</p>
      </div>
    );
  }

  const tabs: { id: Tab; label: string; icon: React.ElementType }[] = [
    { id: 'orders', label: config.ordersTabLabel, icon: ClipboardList },
    { id: 'upcoming', label: 'Próximos cobros', icon: CalendarClock },
    { id: 'stats', label: 'Estadísticas', icon: BarChart3 },
  ];

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center">
            <config.icon size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-primary">{config.title}</h1>
            <p className="text-xs text-text-muted">{config.subtitle} Saldo pendiente total: <strong className="text-text-primary">{formatCurrency(pendingTotal)}</strong></p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void list.reload()} disabled={list.isLoading} className="gap-1.5 h-9">
            <RotateCcw size={14} className={list.isLoading ? 'animate-spin' : ''} /><span>Actualizar</span>
          </Button>
          {canOperate && (
            <Button variant="primary" size="sm" onClick={() => setEditing(null)} className="gap-1.5 h-9"><Plus size={14} /><span>{config.newLabel}</span></Button>
          )}
        </div>
      </div>

      <div role="tablist" aria-label={`Secciones de ${config.title}`} className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-surface-2/60 border border-border w-fit">
        {tabs.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              tab === id ? 'bg-surface text-primary shadow-sm border border-border' : 'text-text-secondary hover:text-text-primary border border-transparent'
            }`}><Icon size={14} />{label}</button>
        ))}
      </div>

      <ListState isLoading={list.isLoading} error={list.error} isEmpty={list.rows === null} onRetry={() => void list.reload()}
        loadingText={`Cargando ${config.itemPlural}...`} emptyText="">
        {tab === 'orders' && (
          <div className="space-y-3">
            <div className="flex flex-wrap gap-2">
              <label className="relative flex-1 min-w-[220px]">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder={config.searchPlaceholder}
                  aria-label="Buscar" className={`${FIELD} w-full pl-9`} />
              </label>
              <select value={status} onChange={(e) => setStatus(e.target.value as StatusFilter)} aria-label="Estado" className={`${FIELD} cursor-pointer`}>
                <option value="all">Todos los estados</option>
                {(Object.keys(COLLECTION_STATUS_LABELS) as CollectionStatus[]).map((s) => <option key={s} value={s}>{COLLECTION_STATUS_LABELS[s]}</option>)}
              </select>
            </div>
            {orders.length === 0 ? (
              <EmptyGuide guide={kind} canCreate={canOperate} onPrimary={() => setEditing(null)} />
            ) : filtered.length === 0 ? (
              <p className="py-12 text-center text-xs text-text-muted">Ningún registro coincide con la búsqueda.</p>
            ) : (
              <OrdersTable kind={kind} orders={filtered} today={today} canOperate={canOperate}
                onPay={(o) => setPayingId(o.id)} onEdit={(o) => setEditing(o)} onVoid={(o) => setVoiding(o)} />
            )}
          </div>
        )}
        {tab === 'upcoming' && <UpcomingTab orders={orders} today={today} onPay={(o) => setPayingId(o.id)} />}
        {tab === 'stats' && <ServiceStatsTab orders={orders} today={today} itemPlural={config.itemPlural} />}
      </ListState>

      <AnimatePresence>
        {editing !== undefined && (
          <OrderFormModal kind={kind} order={editing} onClose={() => setEditing(undefined)}
            onSubmit={async (input) => {
              const result = await saveServiceOrder(company.id, input);
              if (result.ok || ('uncertain' in result && result.uncertain)) await list.reload();
              return result;
            }} />
        )}
        {paying && <OrderPaymentsModal companyId={company.id} order={paying} canOperate={canOperate} onClose={() => setPayingId(null)} />}
        {voiding && (
          <ReasonModal title={`Anular ${config.item} #${voiding.number}`} subtitle={formatCurrency(voiding.total)}
            explanation={`El ${config.item} deja de figurar y de sumar al saldo pendiente, pero queda en la auditoría. Si tiene cobros, anulalos primero.`}
            confirmLabel="Anular" onClose={() => setVoiding(null)}
            onSubmit={async (reason) => {
              const result = await voidServiceOrder(company.id, voiding.id, reason);
              if (result.ok || ('uncertain' in result && result.uncertain)) await list.reload();
              return result;
            }} />
        )}
      </AnimatePresence>
    </div>
  );
};
