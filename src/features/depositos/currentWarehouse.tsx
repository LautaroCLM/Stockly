import React, { createContext, useContext } from 'react';
import { Warehouse as WarehouseIcon } from 'lucide-react';

/** Depósito elegido en esta PC. `name` es null si la empresa tiene un solo depósito (no se muestra nada). */
export interface CurrentWarehouse {
  id: string | null;
  name: string | null;
}

const Ctx = createContext<CurrentWarehouse>({ id: null, name: null });

export const CurrentWarehouseProvider = Ctx.Provider;
export const useCurrentWarehouse = (): CurrentWarehouse => useContext(Ctx);

/** "Entra al depósito: Salón" (o el texto que se pase). Solo aparece si hay más de un depósito. */
export const CurrentWarehouseNote: React.FC<{ label: string; className?: string }> = ({ label, className = '' }) => {
  const { name } = useCurrentWarehouse();
  if (!name) return null;
  return (
    <span className={`inline-flex items-center gap-1 text-[11px] font-medium text-primary-light ${className}`}
      title="Se cambia en el encabezado, con el selector de depósito de esta PC">
      <WarehouseIcon size={12} />{label}: <strong>{name}</strong>
    </span>
  );
};
