import React from 'react';
import { useFoodActions } from '../hooks/useFoodActions';
import type { FoodCatalog } from '../types';
import { CombosEditor } from './CombosEditor';
import { GroupsEditor } from './GroupsEditor';
import { PromosEditor } from './PromosEditor';

interface Props {
  companyId: string;
  catalog: FoodCatalog;
  reload: () => Promise<void>;
}

/** Configuración del módulo: promos de cocina, combos y grupos de botones, en el orden en que se arman. */
export const FoodConfig: React.FC<Props> = ({ companyId, catalog, reload }) => {
  const actions = useFoodActions(reload);
  return (
    <div className="space-y-8 max-w-3xl">
      <PromosEditor companyId={companyId} catalog={catalog} actions={actions} />
      <CombosEditor companyId={companyId} catalog={catalog} actions={actions} />
      <GroupsEditor companyId={companyId} catalog={catalog} actions={actions} />
    </div>
  );
};
