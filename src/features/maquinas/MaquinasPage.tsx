import React, { useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { BarChart3, Clock, DollarSign, Fuel, List, Plus, RotateCcw, ShieldAlert, Tractor, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatDateShort } from '@/lib/formatters';
import { localDateInputValue } from '@/lib/localDate';
import { PERIOD_LABELS, periodRange } from '@/features/finanzas/financeMath';
import type { PeriodKey } from '@/features/finanzas/types';
import type { Company } from '@/types';
import { useMachines } from './hooks/useMachines';
import { machineToInput } from './machineForm';
import type { Machine, MachineInput } from './types';
import { JobsTab } from './components/JobsTab';
import { MachineExpenseTab } from './components/MachineExpenseTab';
import { MachineFormModal } from './components/MachineFormModal';
import { MachinesListTab } from './components/MachinesListTab';
import { MachineStatsTabs } from './components/MachineStatsTabs';

interface MaquinasPageProps {
  company: Company;
  canView: boolean;
  canOperate: boolean;
}

type Tab = 'machines' | 'jobs' | 'fuel' | 'maintenance' | 'stats' | 'profit';
const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: 'machines', label: 'Máquinas', icon: List },
  { id: 'jobs', label: 'Trabajos', icon: Clock },
  { id: 'fuel', label: 'Combustible', icon: Fuel },
  { id: 'maintenance', label: 'Mantenimiento', icon: Wrench },
  { id: 'stats', label: 'Estadísticas', icon: BarChart3 },
  { id: 'profit', label: 'Rentabilidad', icon: DollarSign },
];

const TEXTS = {
  title: 'Máquinas', newLabel: 'Agregar máquina', spent: 'Gastado en máquinas en el período',
  hint: 'Gestión de maquinaria, trabajos, combustible y mantenimiento.',
};

/** Máquinas: listado, trabajos, combustible, mantenimiento, estadísticas y rentabilidad. */
export const MaquinasPage: React.FC<MaquinasPageProps> = ({ company, canView, canOperate }) => {
  const texts = TEXTS;
  const [tab, setTab] = useState<Tab>('machines');
  const [period, setPeriod] = useState<PeriodKey>('month');
  const { from, to } = periodRange(period, localDateInputValue());
  const data = useMachines(company.id, canView, from, to);
  const [editing, setEditing] = useState<MachineInput | null | undefined>(undefined);
  const activeTab = tab;
  const machines: Machine[] = data.machines ?? [];
  const openNew = () => {
    setTab('machines');
    setEditing(null);
  };

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center gap-2 text-text-muted">
        <ShieldAlert size={32} className="text-warning" />
        <p className="text-sm font-semibold text-text-primary">No tenés acceso a este módulo. Pedile acceso al administrador.</p>
      </div>
    );
  }

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center">
            <Tractor size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-primary">{texts.title}</h1>
            <p className="text-xs text-text-muted">{texts.hint} Período: {formatDateShort(from)} al {formatDateShort(to)}.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <select value={period} onChange={(e) => setPeriod(e.target.value as PeriodKey)} aria-label="Período"
            className="h-9 px-3 text-xs bg-surface-2 border border-border rounded-lg text-text-primary focus:outline-none cursor-pointer">
            {(Object.keys(PERIOD_LABELS) as PeriodKey[]).map((key) => <option key={key} value={key}>{PERIOD_LABELS[key]}</option>)}
          </select>
          <Button variant="secondary" size="sm" onClick={() => void data.reload()} disabled={data.isLoading} className="gap-1.5 h-9">
            <RotateCcw size={14} className={data.isLoading ? 'animate-spin' : ''} />
            <span>Actualizar</span>
          </Button>
          {canOperate && (
            <Button variant="primary" size="sm" onClick={openNew} className="gap-1.5 h-9">
              <Plus size={14} />
              <span>{texts.newLabel}</span>
            </Button>
          )}
        </div>
      </div>

      <div role="tablist" aria-label="Secciones de Máquinas" className="flex flex-wrap gap-1.5 p-1 rounded-xl bg-surface-2/60 border border-border w-fit">
        {TABS.map(({ id, label, icon: Icon }) => (
          <button key={id} type="button" role="tab" aria-selected={activeTab === id} onClick={() => setTab(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${
              activeTab === id ? 'bg-surface text-primary shadow-sm border border-border' : 'text-text-secondary hover:text-text-primary border border-transparent'
            }`}>
            <Icon size={14} />{label}
          </button>
        ))}
      </div>

      {activeTab === 'machines' && (
        <MachinesListTab machines={data.machines} costs={data.costs} error={data.error} onReload={() => void data.reload()}
          spentLabel={texts.spent} canOperate={canOperate} onCreate={openNew}
          onEdit={(m) => setEditing(machineToInput(m))} />
      )}
      {activeTab === 'jobs' && <JobsTab companyId={company.id} from={from} to={to} machines={machines} canOperate={canOperate} />}
      {(activeTab === 'fuel' || activeTab === 'maintenance') && (
        <MachineExpenseTab key={activeTab} kind={activeTab === 'fuel' ? 'combustible' : 'mantenimiento'} companyId={company.id}
          from={from} to={to} machines={machines} canOperate={canOperate} />
      )}
      {(activeTab === 'stats' || activeTab === 'profit') && (
        <MachineStatsTabs view={activeTab} companyId={company.id} from={from} to={to} />
      )}

      <AnimatePresence>{editing !== undefined && <MachineFormModal initial={editing} onClose={() => setEditing(undefined)} onSubmit={data.saveMachine} />}</AnimatePresence>
    </div>
  );
};
