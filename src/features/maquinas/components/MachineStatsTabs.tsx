import React from 'react';
import { fetchMachineStats } from '../api/machineWorkApi';
import { useLiveList } from '@/hooks/useLiveList';
import { ProfitabilityTab } from './ProfitabilityTab';
import { StatsTab } from './StatsTab';
import { ListState } from '@/components/shared/FormParts';

interface MachineStatsTabsProps {
  view: 'stats' | 'profit';
  companyId: string;
  from: string;
  to: string;
}

const TABLES = ['machine_jobs', 'expenses', 'machines'] as const;

/** Carga los números por máquina del período y muestra Estadísticas o Rentabilidad. */
export const MachineStatsTabs: React.FC<MachineStatsTabsProps> = ({ view, companyId, from, to }) => {
  const stats = useLiveList(`${companyId}|${from}|${to}`, true, () => fetchMachineStats(companyId, from, to), TABLES,
    'No se pudieron calcular las estadísticas.');
  const rows = stats.rows ?? [];

  return (
    <ListState isLoading={stats.isLoading} error={stats.error} isEmpty={stats.rows === null} onRetry={() => void stats.reload()}
      loadingText="Calculando..." emptyText="Sin datos.">
      {view === 'stats' ? <StatsTab stats={rows} /> : <ProfitabilityTab stats={rows} />}
    </ListState>
  );
};
