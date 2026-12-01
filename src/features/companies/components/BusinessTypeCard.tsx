import React, { useEffect, useState } from 'react';
import { LayoutGrid, Loader2 } from 'lucide-react';
import { Company } from '@/types';
import { Button } from '@/components/ui/Button';
import { toUserMessage } from '@/lib/errorMessages';
import { setCompanyBusinessTypeRpc } from '../api/companiesApi';
import { toBusinessType, type BusinessType } from '../businessTypes';
import { useCompany } from '../hooks/useCompany';
import { BusinessTypePicker } from './BusinessTypePicker';

interface Props {
  company: Company;
  isMasterAdmin: boolean;
  onSaved: (message: string) => void;
}

/** Datos de Empresa → tipo de negocio: define qué módulos se ven por defecto (solo visual, no cambia permisos). */
export const BusinessTypeCard: React.FC<Props> = ({ company, isMasterAdmin, onSaved }) => {
  const { refreshCompanies } = useCompany();
  const current = toBusinessType(company.businessType);
  const [value, setValue] = useState<BusinessType>(current);
  const [isSaving, setIsSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => setValue(current), [current, company.id]);

  const save = async () => {
    setIsSaving(true);
    setError(null);
    try {
      await setCompanyBusinessTypeRpc(company.id, value);
      await refreshCompanies();
      onSaved('Tipo de negocio actualizado: el menú se ajustó.');
    } catch (err) {
      setError(toUserMessage(err, 'No se pudo cambiar el tipo de negocio.'));
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <section className="rounded-xl border border-border bg-surface p-4 space-y-3" aria-labelledby="business-type-title">
      <div className="flex items-start gap-3">
        <span className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0 border bg-primary/10 border-primary/25 text-primary"><LayoutGrid size={16} /></span>
        <div>
          <h2 id="business-type-title" className="text-sm font-bold text-text-primary">Tipo de negocio</h2>
          <p className="text-xs text-text-muted">
            Elige qué módulos se ven por defecto en el menú. Es solo visual: no cambia permisos, y en cualquier momento cada persona
            puede mostrar u ocultar módulos desde Mis preferencias.
          </p>
        </div>
      </div>
      <BusinessTypePicker value={value} onChange={setValue} disabled={!isMasterAdmin || isSaving} />
      {error && <p role="alert" className="text-xs text-danger">{error}</p>}
      {isMasterAdmin ? (
        <div className="flex justify-end">
          <Button disabled={isSaving || value === current} onClick={() => void save()}>
            {isSaving && <Loader2 size={13} className="animate-spin" />}<span>Guardar tipo de negocio</span>
          </Button>
        </div>
      ) : (
        <p className="text-[11px] text-text-muted">Solo el administrador puede cambiarlo.</p>
      )}
    </section>
  );
};
