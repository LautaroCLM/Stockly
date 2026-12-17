import React from 'react';
import { CountUpText } from '@/components/motion/CountUpText';
import { Card, CardContent } from '@/components/ui/Card';
import { formatCurrency, formatPercent, formatPercentValue } from '@/lib/formatters';
import { averageTicket, deltaPercent, grossMarginPercent, grossProfit, operatingResult } from '../financeMath';
import type { FinancialSummary } from '../types';

const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

interface KpiProps {
  label: string;
  value: string;
  detail?: React.ReactNode;
  tone?: string;
}

const Kpi: React.FC<KpiProps> = ({ label, value, detail, tone = 'text-text-primary' }) => (
  <Card className="border-border bg-surface">
    <CardContent className="p-4 space-y-1">
      <p className="text-[11px] text-text-muted">{label}</p>
      <p className={`text-xl font-bold tabular-nums ${tone}`}><CountUpText text={value} /></p>
      {detail && <p className="text-[11px] text-text-muted">{detail}</p>}
    </CardContent>
  </Card>
);

/** Variación contra el período anterior, en verde si mejora y en rojo si empeora. */
const Delta: React.FC<{ current: number; previous: number; goodWhenUp?: boolean }> = ({ current, previous, goodWhenUp = true }) => {
  const delta = deltaPercent(current, previous);
  if (delta === null) return <span>Sin datos del período anterior</span>;
  const isGood = delta === 0 || delta > 0 === goodWhenUp;
  return (
    <span>
      <span className={isGood ? 'text-emerald-400' : 'text-danger'}>{formatPercent(delta)}</span> vs. período anterior
    </span>
  );
};

interface FinanceKpiCardsProps {
  current: FinancialSummary;
  previous: FinancialSummary | null;
}

/** Vendido, costo, ganancia bruta, compras, anuladas e inventario del período. */
export const FinanceKpiCards: React.FC<FinanceKpiCardsProps> = ({ current, previous }) => {
  const profit = grossProfit(current);
  const margin = grossMarginPercent(current);
  const ticket = averageTicket(current);
  const result = operatingResult(current);

  return (
    <div data-stagger className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      <Kpi label="Vendido" value={formatCurrency(current.salesTotal)}
        detail={<>{plural(current.salesCount, 'venta', 'ventas')}{ticket !== null && ` · ticket promedio ${formatCurrency(ticket)}`}{previous && <><br /><Delta current={current.salesTotal} previous={previous.salesTotal} /></>}</>} />
      <Kpi label="Costo de la mercadería vendida" value={formatCurrency(current.cogsTotal)}
        detail="Costo que tenía cada producto al momento de venderse" />
      <Kpi label="Ganancia bruta" value={formatCurrency(profit)} tone={profit >= 0 ? 'text-emerald-400' : 'text-danger'}
        detail={<>{margin !== null ? `Margen ${formatPercentValue(margin)} sobre lo vendido` : 'Sin ventas en el período'}{previous && <><br /><Delta current={profit} previous={grossProfit(previous)} /></>}</>} />
      <Kpi label="Gastos" value={formatCurrency(current.expensesTotal)}
        detail={<>{plural(current.expensesCount, 'gasto', 'gastos')}{previous && <><br /><Delta current={current.expensesTotal} previous={previous.expensesTotal} goodWhenUp={false} /></>}</>} />
      <Kpi label="Resultado después de gastos" value={formatCurrency(result)} tone={result >= 0 ? 'text-emerald-400' : 'text-danger'}
        detail={<>Ganancia bruta menos gastos{previous && <><br /><Delta current={result} previous={operatingResult(previous)} /></>}</>} />
      <Kpi label="Compras a proveedores" value={formatCurrency(current.purchasesTotal)}
        detail={<>{plural(current.purchasesCount, 'compra', 'compras')}{previous && <><br /><Delta current={current.purchasesTotal} previous={previous.purchasesTotal} goodWhenUp={false} /></>}</>} />
      <Kpi label="Ventas anuladas" value={formatCurrency(current.cancelledTotal)}
        detail={`${plural(current.cancelledCount, 'venta anulada', 'ventas anuladas')} (no suman a lo vendido)`} tone={current.cancelledCount > 0 ? 'text-amber-400' : undefined} />
      <Kpi label="Vendido a cuenta corriente" value={formatCurrency(current.creditSalesTotal)}
        detail={`Parte de lo vendido que todavía no se cobró. Cobros de cuenta corriente del período: ${formatCurrency(current.collectionsTotal)}`} />
      <Kpi label="Total a cobrar a clientes" value={formatCurrency(current.receivableTotal)}
        detail="Saldo actual de todos los clientes con deuda (no depende del período)" tone={current.receivableTotal > 0 ? 'text-amber-400' : undefined} />
      {(current.serviceCollectionsTotal > 0 || current.serviceReceivableTotal > 0) && (
        <Kpi label="Cobrado de Atmosférico y Municipio" value={formatCurrency(current.serviceCollectionsTotal)}
          detail={`Cobros de servicios y órdenes del período. Saldo pendiente actual: ${formatCurrency(current.serviceReceivableTotal)}`} />
      )}
      <Kpi label="Compras a crédito" value={formatCurrency(current.creditPurchasesTotal)}
        detail={`Parte de las compras que quedó a pagar. Pagos a proveedores del período: ${formatCurrency(current.supplierPaymentsTotal)}`} />
      <Kpi label="Deuda con proveedores" value={formatCurrency(current.payablesTotal)}
        detail="Saldo actual de todo lo que se debe a proveedores (no depende del período)" tone={current.payablesTotal > 0 ? 'text-amber-400' : undefined} />
      <Kpi label="Valor del inventario" value={formatCurrency(current.inventoryValue)}
        detail="Existencias actuales valuadas al costo (no depende del período)" />
    </div>
  );
};
