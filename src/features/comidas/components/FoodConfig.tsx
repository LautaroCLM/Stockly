import React from 'react';
import type { Company } from '@/types';
import { useFoodActions } from '../hooks/useFoodActions';
import type { FoodCatalog } from '../types';
import { CombosEditor } from './CombosEditor';
import { GroupsEditor } from './GroupsEditor';
import { KitchenToggleCard } from './KitchenToggleCard';
import { PromosEditor } from './PromosEditor';

interface Props {
  company: Company;
  catalog: FoodCatalog;
  reload: () => Promise<void>;
}

/** Configuración del módulo: comanda de cocina, promos, combos y grupos de botones, en el orden en que se arman. */
export const FoodConfig: React.FC<Props> = ({ company, catalog, reload }) => {
  const actions = useFoodActions(reload);
  const companyId = company.id;
  return (
    <div className="space-y-8 max-w-3xl">
      <KitchenToggleCard company={company} />
      <PromosEditor companyId={companyId} catalog={catalog} actions={actions} />
      <CombosEditor companyId={companyId} catalog={catalog} actions={actions} />
      <GroupsEditor companyId={companyId} catalog={catalog} actions={actions} />
    </div>
  );
};
