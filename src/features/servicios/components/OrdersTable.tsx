import React from 'react';
import { Ban, HandCoins, Pencil } from 'lucide-react';
import { formatCurrency, formatDateShort } from '@/lib/formatters';
import { TD, TH } from '@/components/shared/FormParts';
import { collectionStatus, isOverdue, orderBalance } from '../serviceMath';
import { COLLECTION_STATUS_LABELS } from '../types';
import type { CollectionStatus, ServiceKind, ServiceOrder } from '../types';

const STATUS_STYLE: Record<CollectionStatus | 'vencido', string> = {
  pendiente: 'bg-amber-500/10 text-amber-400 border-amber-500/25',
  parcial: 'bg-sky-500/10 text-sky-400 border-sky-500/25',
  cobrado: 'bg-emerald-500/10 text-emerald-400 border-emerald-500/25',
  vencido: 'bg-danger/10 text-danger border-danger/30',
};

export const StatusBadge: React.FC<{ order: ServiceOrder; today: string }> = ({ order, today }) => {
  const status = collectionStatus(order);
  const overdue = isOverdue(order, today);
  return (
    <span className={`inline-block px-2 py-0.5 rounded-md border text-[10px] font-bold uppercase tracking-wide ${STATUS_STYLE[overdue ? 'vencido' : status]}`}>
      {overdue ? 'Vencido' : COLLECTION_STATUS_LABELS[status]}
    </span>
  );
};

interface OrdersTableProps {
  kind: ServiceKind;
  orders: ServiceOrder[];
  today: string;
  canOperate: boolean;
  onPay: (order: ServiceOrder) => void;
  onEdit: (order: ServiceOrder) => void;
  onVoid: (order: ServiceOrder) => void;
}

const Muted: React.FC<{ children: React.ReactNode }> = ({ children }) => <span className="block text-[11px] text-text-muted">{children}</span>;

/** Tabla de servicios u órdenes con su estado de cobro y saldo pendiente. */
export const OrdersTable: React.FC<OrdersTableProps> = ({ kind, orders, today, canOperate, onPay, onEdit, onVoid }) => {
  const isAtmo = kind === 'atmosferico';
  const iconBtn = 'p-1.5 rounded-md text-text-muted hover:bg-surface-2';
  return (
    <div className="overflow-x-auto border border-border rounded-xl bg-surface">
      <table className="w-full text-xs min-w-[980px]">
        <thead>
          <tr className="text-left text-text-muted border-b border-border bg-surface-2/60">
            <th className={TH}>Número</th><th className={TH}>Fecha</th>
            {isAtmo ? (
              <><th className={TH}>Cliente / Organismo</th><th className={TH}>Dirección</th><th className={TH}>Descripción</th></>
            ) : (
              <><th className={TH}>Expediente / OC</th><th className={TH}>Detalle</th></>
            )}
            <th className={`${TH} text-right`}>Total</th><th className={TH}>Fecha est. cobro</th><th className={TH}>Estado</th>
            <th className={`${TH} text-right`}>Saldo pendiente</th><th className={TH} aria-label="Acciones" />
          </tr>
        </thead>
        <tbody>
          {orders.map((o) => {
            const balance = orderBalance(o);
            return (
              <tr key={o.id} className="border-b border-border/60 last:border-b-0 align-top">
                <td className={`${TD} font-mono font-semibold text-text-primary`}>#{o.number}</td>
                <td className={`${TD} text-text-secondary`}>{formatDateShort(o.date)}</td>
                {isAtmo ? (
                  <>
                    <td className="p-3 min-w-[150px]"><span className="font-semibold text-text-primary">{o.clientName ?? '—'}</span>{o.clientPhone && <Muted>Tel: {o.clientPhone}</Muted>}</td>
                    <td className="p-3 text-text-secondary min-w-[140px]">{o.address ?? '—'}</td>
                    <td className="p-3 text-text-secondary min-w-[160px]">{o.description ?? '—'}{o.notes && <Muted>{o.notes}</Muted>}</td>
                  </>
                ) : (
                  <>
                    <td className="p-3 whitespace-nowrap"><span className="text-text-primary">Exp: {o.expedientNumber ?? '—'}</span><Muted>OC: {o.purchaseOrder ?? '—'}</Muted></td>
                    <td className="p-3 text-text-secondary min-w-[200px]">{o.description ?? o.clientName ?? '—'}{o.notes && <Muted>{o.notes}</Muted>}</td>
                  </>
                )}
                <td className={`${TD} text-right tabular-nums font-semibold text-text-primary`}>{formatCurrency(o.total)}</td>
                <td className={`${TD} text-text-secondary`}>{o.dueDate ? formatDateShort(o.dueDate) : '—'}</td>
                <td className={TD}><StatusBadge order={o} today={today} /></td>
                <td className={`${TD} text-right tabular-nums font-bold ${balance > 0 ? 'text-danger' : 'text-emerald-400'}`}>{formatCurrency(balance)}</td>
                <td className={`${TD} text-right`}>
                  <button type="button" onClick={() => onPay(o)} aria-label={`Cobros de #${o.number}`} title="Cobros"
                    className={`${iconBtn} hover:text-primary`}><HandCoins size={14} /></button>
                  {canOperate && (
                    <>
                      <button type="button" onClick={() => onEdit(o)} aria-label={`Editar #${o.number}`} title="Editar"
                        className={`${iconBtn} hover:text-text-primary`}><Pencil size={14} /></button>
                      <button type="button" onClick={() => onVoid(o)} aria-label={`Anular #${o.number}`} title="Anular"
                        className={`${iconBtn} hover:text-danger`}><Ban size={14} /></button>
                    </>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
