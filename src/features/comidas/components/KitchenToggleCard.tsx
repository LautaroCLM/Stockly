import React, { useState } from 'react';
import { ChefHat, Loader2 } from 'lucide-react';
import type { Company } from '@/types';
import { toUserMessage } from '@/lib/errorMessages';
import { setCompanyFoodKitchenRpc } from '@/features/companies/api/companiesApi';
import { useCompany } from '@/features/companies/hooks/useCompany';
import { Switch } from '@/components/ui/Switch';

interface Props {
  company: Company;
}

/** Configuración → usar o no la comanda de cocina. Sin ella el mostrador es una venta rápida de kiosco. */
export const KitchenToggleCard: React.FC<Props> = ({ company }) => {
  const { refreshCompanies } = useCompany();
  const enabled = company.foodKitchenEnabled !== false;
  const isMasterAdmin = company.role === 'master_admin';
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const toggle = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await setCompanyFoodKitchenRpc(company.id, !enabled);
      await refreshCompanies();
    } catch (err) {
      setError(toUserMessage(err, 'No se pudo cambiar la comanda de cocina.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 space-y-2" aria-labelledby="kitchen-toggle-title">
      <div className="flex items-start gap-3">
        <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border bg-primary/10 border-primary/25 text-primary"><ChefHat size={16} /></span>
        <div className="flex-1 min-w-0">
          <h2 id="kitchen-toggle-title" className="text-sm font-bold text-text-primary">Comanda de cocina</h2>
          <p className="text-xs text-text-muted">
            {enabled
              ? 'Cada venta genera un pedido numerado con nombre, aclaraciones y comanda impresa.'
              : 'Venta rápida de kiosco: escaneás o tocás, cobrás y listo. Sin número de pedido ni comanda.'}
          </p>
        </div>
        <Switch checked={enabled} onChange={() => void toggle()} label="Usar comanda de cocina" disabled={!isMasterAdmin || isSaving} />
      </div>
      {isSaving && <p className="text-[11px] text-text-muted"><Loader2 size={11} className="inline animate-spin mr-1" />Guardando…</p>}
      {!isMasterAdmin && <p className="text-[11px] text-text-muted">Solo el administrador puede cambiarlo.</p>}
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
    </section>
  );
};
