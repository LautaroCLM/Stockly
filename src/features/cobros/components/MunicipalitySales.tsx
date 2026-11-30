import React, { useCallback, useEffect, useState } from 'react';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { Eye, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency, formatDateTime } from '@/lib/formatters';
import { toUserMessage } from '@/lib/errorMessages';
import { useOnDataChange } from '@/features/realtime/hooks/useOnDataChange';
import type { DataTable } from '@/features/realtime/changeBus';
import type { Sale } from '@/features/inventario/types';
import { paymentMethodLabel } from '@/features/inventario/paymentMethods';
import { fetchSalesPage } from '@/features/ventas/api/salesHistoryApi';

const REALTIME_TABLES: readonly DataTable[] = ['sales'];
const LIMIT = 50;

interface Props {
  companyId: string;
  customerIds: readonly string[];
  onViewReceipt?: (sale: Sale) => void;
}

/** Módulo Municipio: las últimas ventas a los clientes marcados como municipio, con su ticket. */
export const MunicipalitySales: React.FC<Props> = ({ companyId, customerIds, onViewReceipt }) => {
  const [sales, setSales] = useState<Sale[] | null>(null);
  const [total, setTotal] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const idsKey = [...customerIds].sort().join(',');

  const load = useCallback(async () => {
    try {
      const page = await fetchSalesPage(companyId, { search: '', matchingCustomerIds: [] }, 0, LIMIT, idsKey ? idsKey.split(',') : []);
      setSales(page.rows);
      setTotal(page.total);
      setError(null);
    } catch (err) {
      setError(toUserMessage(err, 'No se pudieron cargar las ventas al municipio.'));
    }
  }, [companyId, idsKey]);

  useEffect(() => {
    void load();
  }, [load]);
  useOnDataChange(REALTIME_TABLES, () => void load());

  if (customerIds.length === 0) return null;

  return (
    <section className="space-y-2">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold text-text-primary">Ventas a municipios</h2>
        {total > LIMIT && <span className="text-[11px] text-text-muted">Últimas {LIMIT} de {total}. Las demás, en Historial de Ventas.</span>}
      </div>
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      {sales === null ? (
        !error && <p className="py-6 text-center text-xs text-text-muted"><Loader2 size={14} className="inline animate-spin mr-2" />Cargando ventas...</p>
      ) : sales.length === 0 ? (
        <EmptyGuide guide="municipio-ventas" compact />
      ) : (
        <div className="overflow-x-auto border border-border rounded-xl bg-surface">
          <table className="w-full text-xs min-w-[560px]">
            <thead>
              <tr className="text-text-muted border-b border-border text-left">
                <th className="p-2.5">Comprobante</th><th className="p-2.5">Fecha</th><th className="p-2.5">Cliente</th>
                <th className="p-2.5">Pago</th><th className="p-2.5 text-right">Total</th>{onViewReceipt && <th className="p-2.5" aria-label="Ticket" />}
              </tr>
            </thead>
            <tbody>
              {sales.map((s) => (
                <tr key={s.id} className="border-b border-border/60 last:border-b-0">
                  <td className="p-2.5 font-mono font-semibold text-text-primary">
                    {s.saleNumber} {s.status === 'anulada' && <Badge variant="danger" size="sm">Anulada</Badge>}
                  </td>
                  <td className="p-2.5 text-text-secondary whitespace-nowrap">{formatDateTime(s.createdAt)}</td>
                  <td className="p-2.5 text-text-primary">{s.clientName}</td>
                  <td className="p-2.5 text-text-secondary">{s.payments.map((p) => paymentMethodLabel(p.method)).join(', ')}</td>
                  <td className={`p-2.5 text-right tabular-nums font-semibold ${s.status === 'anulada' ? 'line-through text-text-muted' : 'text-text-primary'}`}>
                    {formatCurrency(s.total)}
                  </td>
                  {onViewReceipt && (
                    <td className="p-2.5 text-right">
                      <Button size="sm" variant="secondary" className="h-7 px-2 gap-1 text-xs" onClick={() => onViewReceipt(s)}>
                        <Eye size={13} /><span>Ticket</span>
                      </Button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
