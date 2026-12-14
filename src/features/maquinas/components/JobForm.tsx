import React, { useState } from 'react';
import { Loader2, PlusCircle, Save } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatters';
import { localDateInputValue } from '@/lib/localDate';
import { CASH_FIELD_CLASS, CashFormError } from '@/features/caja/components/CashModalShell';
import { hoursBetween, hoursToText, previewJobTotal, validateJob } from '../jobMath';
import type { Machine, MachineActionResult, MachineJobInput } from '../types';
import { FormCard, FormField } from '@/components/shared/FormParts';

interface JobFormProps {
  machines: Machine[];
  onSubmit: (input: MachineJobInput) => Promise<MachineActionResult>;
}

const emptyJob = (): MachineJobInput => ({
  machineId: '', date: localDateInputValue(), customerName: '', operatorName: '', startTime: '', endTime: '',
  hours: '', pricePerHour: '', notes: '',
});

/** "Registrar trabajo": las horas salen solas de inicio y fin, y el total de horas x precio. */
export const JobForm: React.FC<JobFormProps> = ({ machines, onSubmit }) => {
  const [values, setValues] = useState<MachineJobInput>(emptyJob);
  const [error, setError] = useState<{ message: string; uncertain?: boolean } | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const set = <K extends keyof MachineJobInput>(key: K, value: MachineJobInput[K]) => {
    setSaved(false);
    setValues((v) => {
      const next = { ...v, [key]: value };
      if (key === 'startTime' || key === 'endTime') {
        const hours = hoursBetween(next.startTime, next.endTime);
        if (hours !== null) next.hours = hoursToText(hours);
      }
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateJob(values, localDateInputValue());
    if (problem) return setError({ message: problem });
    setIsSubmitting(true);
    setError(null);
    const result = await onSubmit(values);
    setIsSubmitting(false);
    if (result.ok) {
      // Se conservan fecha, máquina, operador y precio: suelen repetirse en la carga siguiente
      setValues((v) => ({ ...emptyJob(), date: v.date, machineId: v.machineId, operatorName: v.operatorName, pricePerHour: v.pricePerHour }));
      setSaved(true);
    } else setError({ message: result.message, uncertain: result.uncertain });
  };

  const total = previewJobTotal(values);
  const field = (key: 'customerName' | 'operatorName' | 'hours' | 'pricePerHour', props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input id={`job-${key}`} value={values[key]} onChange={(e) => set(key, e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS} {...props} />
  );

  return (
    <FormCard title="Registrar trabajo" icon={<PlusCircle size={16} />}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <FormField id="job-date" label="Fecha" required>
            <input id="job-date" type="date" value={values.date} max={localDateInputValue()} onChange={(e) => set('date', e.target.value)}
              disabled={isSubmitting} className={CASH_FIELD_CLASS} />
          </FormField>
          <FormField id="job-machine" label="Máquina" required>
            <select id="job-machine" value={values.machineId} onChange={(e) => set('machineId', e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS}>
              <option value="">Seleccionar máquina...</option>
              {machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </FormField>
          <FormField id="job-customerName" label="Cliente">{field('customerName', { maxLength: 120, placeholder: 'Nombre del cliente' })}</FormField>
          <FormField id="job-operatorName" label="Operador">{field('operatorName', { maxLength: 120, placeholder: 'Nombre del operador' })}</FormField>
          <FormField id="job-start" label="Hora de inicio">
            <input id="job-start" type="time" value={values.startTime} onChange={(e) => set('startTime', e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS} />
          </FormField>
          <FormField id="job-end" label="Hora de fin">
            <input id="job-end" type="time" value={values.endTime} onChange={(e) => set('endTime', e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS} />
          </FormField>
          <FormField id="job-hours" label="Horas trabajadas" required>{field('hours', { inputMode: 'decimal', placeholder: '0,0' })}</FormField>
          <FormField id="job-pricePerHour" label="Precio por hora ($)">{field('pricePerHour', { inputMode: 'decimal', placeholder: '0,00' })}</FormField>
          <FormField id="job-total" label="Total generado ($)">
            <output id="job-total" className={`${CASH_FIELD_CLASS} block font-semibold tabular-nums`}>
              {total === null ? <span className="text-text-muted font-normal">Calculado automáticamente</span> : formatCurrency(total)}
            </output>
          </FormField>
        </div>
        <FormField id="job-notes" label="Observaciones">
          <textarea id="job-notes" rows={2} maxLength={500} value={values.notes} onChange={(e) => set('notes', e.target.value)}
            placeholder="Notas del trabajo..." disabled={isSubmitting} className={`${CASH_FIELD_CLASS} resize-y`} />
        </FormField>
        <CashFormError message={error?.message ?? null} uncertain={error?.uncertain} />
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="gap-1.5">
            {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>Guardar trabajo</span>
          </Button>
          {saved && <span role="status" className="text-emerald-400">Trabajo guardado.</span>}
          {machines.length === 0 && <span className="text-text-muted">Primero agregá una máquina operativa.</span>}
        </div>
      </form>
    </FormCard>
  );
};
