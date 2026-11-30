import React, { useState } from 'react';
import { EmptyGuide } from '@/components/shared/EmptyGuide';
import { AnimatePresence } from 'motion/react';
import { AlertTriangle, Loader2, Plus, RotateCcw, ShieldAlert, UserCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { Company } from '@/types';
import { useStaff } from './hooks/useStaff';
import type { Employee, EmployeeInput, ScheduleBlock } from './types';
import { AttendanceTab } from './components/AttendanceTab';
import { EmployeeFormModal, employeeToInput } from './components/EmployeeFormModal';
import { ScheduleModal } from './components/ScheduleModal';
import { StaffTab } from './components/StaffTab';
import { TodayTab } from './components/TodayTab';
import { CommissionsTab } from '@/features/comisiones/components/CommissionsTab';

type Tab = 'today' | 'staff' | 'attendance' | 'commissions';
const TABS: { id: Tab; label: string }[] = [
  { id: 'today', label: 'Fichaje de hoy' },
  { id: 'staff', label: 'Personal y horarios' },
  { id: 'attendance', label: 'Asistencia' },
  { id: 'commissions', label: 'Comisiones' },
];

interface EmpleadosPageProps {
  company: Company;
  canView: boolean;
  canOperate: boolean;
}

/** Empleados: personal, horarios semanales y registro de entrada y salida. */
export const EmpleadosPage: React.FC<EmpleadosPageProps> = ({ company, canView, canOperate }) => {
  const staff = useStaff(company.id, canView);
  const [tab, setTab] = useState<Tab>('today');
  const [editing, setEditing] = useState<EmployeeInput | null | undefined>(undefined);
  const [scheduling, setScheduling] = useState<Employee | null>(null);

  if (!canView) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-center gap-2 text-text-muted">
        <ShieldAlert size={32} className="text-warning" />
        <p className="text-sm font-semibold text-text-primary">No tenés acceso a este módulo. Pedile acceso al administrador.</p>
      </div>
    );
  }

  const employees = staff.employees ?? [];
  const scheduleOf = (e: Employee): ScheduleBlock[] => staff.schedules[e.id] ?? [];

  return (
    <div className="space-y-5 max-w-6xl mx-auto pb-12">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-surface-2 border border-border flex items-center justify-center">
            <UserCheck size={20} className="text-primary" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-text-primary">Empleados</h1>
            <p className="text-xs text-text-muted">Personal de {company.name}: horarios y registro de entrada y salida. Las horas se muestran en la hora de este dispositivo.</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" size="sm" onClick={() => void staff.reload()} disabled={staff.isLoading} className="gap-1.5 h-9">
            <RotateCcw size={14} className={staff.isLoading ? 'animate-spin' : ''} /><span>Actualizar</span>
          </Button>
          {canOperate && (
            <Button variant="primary" size="sm" onClick={() => { setTab('staff'); setEditing(null); }} className="gap-1.5 h-9">
              <Plus size={14} /><span>Nuevo empleado</span>
            </Button>
          )}
        </div>
      </div>

      <div role="tablist" className="flex flex-wrap gap-1.5">
        {TABS.map((t) => (
          <button key={t.id} role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
              tab === t.id ? 'bg-primary/10 border-primary text-text-primary' : 'bg-surface-2 border-border text-text-secondary hover:text-text-primary'
            }`}>{t.label}</button>
        ))}
      </div>

      {staff.error && (
        <div role="alert" className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs flex items-center gap-2">
          <AlertTriangle size={14} /><span className="flex-1">{staff.error}</span>
          <Button variant="secondary" size="sm" onClick={() => void staff.reload()}>Reintentar</Button>
        </div>
      )}

      {staff.employees === null ? (
        !staff.error && <p className="py-12 text-center text-xs text-text-muted"><Loader2 size={16} className="inline animate-spin mr-2 text-primary" />Cargando personal...</p>
      ) : tab === 'today' ? (
        <TodayTab employees={employees} schedules={staff.schedules} today={staff.today} onClockIn={staff.clockIn} onClockOut={staff.clockOut}
          onCreateEmployee={canOperate ? () => { setTab('staff'); setEditing(null); } : undefined} />
      ) : tab === 'staff' ? (
        employees.length === 0 ? (
          <EmptyGuide guide="empleados" canCreate={canOperate} onPrimary={() => setEditing(null)} />
        ) : (
          <StaffTab employees={employees} schedules={staff.schedules} onEdit={(e) => setEditing(employeeToInput(e))} onSchedule={setScheduling} canEdit={canOperate} />
        )
      ) : tab === 'attendance' ? (
        <AttendanceTab companyId={company.id} employees={employees} canEdit={canOperate} />
      ) : (
        <CommissionsTab companyId={company.id} employees={employees} canOperate={canOperate} />
      )}

      <AnimatePresence>{editing !== undefined && <EmployeeFormModal initial={editing} onClose={() => setEditing(undefined)} onSubmit={staff.saveEmployee} />}</AnimatePresence>
      <AnimatePresence>{scheduling && <ScheduleModal employee={scheduling} initial={scheduleOf(scheduling)} onClose={() => setScheduling(null)} onSubmit={staff.saveSchedule} />}</AnimatePresence>
    </div>
  );
};
