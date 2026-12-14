import React, { useMemo, useState } from 'react';
import { AlertTriangle, Loader2 } from 'lucide-react';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatters';
import { fromHundredths, toHundredths } from '@/lib/decimal';
import type { Machine, MachineCost } from '../types';
import { MachinesTable } from './MachinesTable';

interface MachinesListTabProps {
  machines: Machine[] | null;
  costs: MachineCost[];
  error: string | null;
  onReload: () => void;
  spentLabel: string;
  canOperate: boolean;
  onCreate: () => void;
  onEdit: (machine: Machine) => void;
}

/** Lista de máquinas con su estado y lo gastado en el período. */
export const MachinesListTab: React.FC<MachinesListTabProps> = ({
  machines, costs, error, onReload, spentLabel, canOperate, onCreate, onEdit,
}) => {
  const [showInactive, setShowInactive] = useState(false);
  const costById = useMemo(() => Object.fromEntries(costs.map((c): [string, MachineCost] => [c.machineId, c])), [costs]);
  const ofType = machines ?? [];
  const typeIds = new Set(ofType.map((m) => m.id));
  const visible = ofType.filter((m) => showInactive || m.status !== 'inactive');
  const totalCents = costs.filter((c) => typeIds.has(c.machineId)).reduce((sum, c) => sum + toHundredths(c.total), 0);
  const hiddenCount = ofType.length - visible.length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-4 text-xs text-text-muted">
        <span>{spentLabel}: <strong className="text-text-primary">{formatCurrency(fromHundredths(totalCents))}</strong></span>
        <label className="flex items-center gap-2 text-text-secondary cursor-pointer ml-auto">
          <input type="checkbox" checked={showInactive} onChange={(e) => setShowInactive(e.target.checked)} />
          Mostrar inactivas{hiddenCount > 0 && ` (${hiddenCount})`}
        </label>
      </div>

      {error && (
        <div role="alert" className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs flex items-center gap-2">
          <AlertTriangle size={14} />
          <span className="flex-1">{error}</span>
          <Button variant="secondary" size="sm" onClick={onReload}>Reintentar</Button>
        </div>
      )}

      {machines === null ? (
        !error && (
          <p className="py-12 text-center text-xs text-text-muted">
            <Loader2 size={16} className="inline animate-spin mr-2 text-primary" />
            Cargando máquinas...
          </p>
        )
      ) : visible.length === 0 ? (
        ofType.length === 0 ? (
          <EmptyGuide guide="maquinas" canCreate={canOperate} onPrimary={onCreate} />
        ) : (
          <p className="py-12 text-center text-xs text-text-muted">No hay máquinas operativas. Activá "Mostrar inactivas" para ver el resto.</p>
        )
      ) : (
        <MachinesTable machines={visible} costs={costById} onEdit={onEdit} canEdit={canOperate} />
      )}
    </div>
  );
};
