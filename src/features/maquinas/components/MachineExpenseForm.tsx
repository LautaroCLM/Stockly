import React, { useState } from 'react';
import { Fuel, Loader2, Save, Wrench } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { formatCurrency } from '@/lib/formatters';
import { localDateInputValue } from '@/lib/localDate';
import { CASH_FIELD_CLASS, CashFormError } from '@/features/caja/components/CashModalShell';
import { EXPENSE_METHOD_LABELS, EXPENSE_PAYMENT_METHODS } from '@/features/gastos/types';
import { emptyMachineExpense, pricePerLiter, validateMachineExpense } from '../machineExpenseForm';
import { MAINTENANCE_KINDS, MAINTENANCE_KIND_LABELS } from '../types';
import type { Machine, MachineActionResult, MachineExpenseInput, MachineExpenseKind, MaintenanceKind } from '../types';
import { FormCard, FormField } from '@/components/shared/FormParts';

interface MachineExpenseFormProps {
  kind: MachineExpenseKind;
  machines: Machine[];
  onSubmit: (input: MachineExpenseInput) => Promise<MachineActionResult>;
}

/** Carga de combustible o mantenimiento. Se guarda como gasto de la máquina (aparece en Gastos y Finanzas). */
export const MachineExpenseForm: React.FC<MachineExpenseFormProps> = ({ kind, machines, onSubmit }) => {
  const isFuel = kind === 'combustible';
  const [values, setValues] = useState<MachineExpenseInput>(() => emptyMachineExpense(kind, localDateInputValue()));
  const [error, setError] = useState<{ message: string; uncertain?: boolean } | null>(null);
  const [saved, setSaved] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const set = <K extends keyof MachineExpenseInput>(key: K, value: MachineExpenseInput[K]) => {
    setSaved(false);
    setValues((v) => ({ ...v, [key]: value, ...(key === 'paymentMethod' && value !== 'efectivo' ? { payFromCash: false } : {}) }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const problem = validateMachineExpense(values, localDateInputValue());
    if (problem) return setError({ message: problem });
    setIsSubmitting(true);
    setError(null);
    const result = await onSubmit(values);
    setIsSubmitting(false);
    if (result.ok) {
      setValues((v) => ({ ...emptyMachineExpense(kind, v.date), machineId: v.machineId, paymentMethod: v.paymentMethod }));
      setSaved(true);
    } else setError({ message: result.message, uncertain: result.uncertain });
  };

  const perLiter = isFuel ? pricePerLiter(values.amount, values.liters) : null;
  const text = (key: 'amount' | 'liters' | 'hourMeter' | 'description', props: React.InputHTMLAttributes<HTMLInputElement>) => (
    <input id={`mexp-${kind}-${key}`} value={values[key]} onChange={(e) => set(key, e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS} {...props} />
  );
  const id = (key: string) => `mexp-${kind}-${key}`;

  return (
    <FormCard title={isFuel ? 'Registrar carga de combustible' : 'Registrar mantenimiento'} icon={isFuel ? <Fuel size={16} /> : <Wrench size={16} />}>
      <form onSubmit={handleSubmit} className="space-y-3 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <FormField id={id('date')} label="Fecha" required>
            <input id={id('date')} type="date" value={values.date} max={localDateInputValue()} onChange={(e) => set('date', e.target.value)}
              disabled={isSubmitting} className={CASH_FIELD_CLASS} />
          </FormField>
          <FormField id={id('machine')} label="Máquina" required>
            <select id={id('machine')} value={values.machineId} onChange={(e) => set('machineId', e.target.value)} disabled={isSubmitting} className={CASH_FIELD_CLASS}>
              <option value="">Seleccionar máquina...</option>
              {machines.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
            </select>
          </FormField>
          {isFuel ? (
            <FormField id={id('liters')} label="Litros" required>{text('liters', { inputMode: 'decimal', placeholder: '0,00' })}</FormField>
          ) : (
            <FormField id={id('mkind')} label="Tipo" required>
              <select id={id('mkind')} value={values.maintenanceKind} onChange={(e) => set('maintenanceKind', e.target.value as MaintenanceKind)}
                disabled={isSubmitting} className={CASH_FIELD_CLASS}>
                {MAINTENANCE_KINDS.map((k) => <option key={k} value={k}>{MAINTENANCE_KIND_LABELS[k]}</option>)}
              </select>
            </FormField>
          )}
          <FormField id={id('amount')} label="Importe ($)" required>{text('amount', { inputMode: 'decimal', placeholder: '0,00' })}</FormField>
          <FormField id={id('method')} label="Forma de pago" required>
            <select id={id('method')} value={values.paymentMethod} onChange={(e) => set('paymentMethod', e.target.value as MachineExpenseInput['paymentMethod'])}
              disabled={isSubmitting} className={CASH_FIELD_CLASS}>
              {EXPENSE_PAYMENT_METHODS.map((m) => <option key={m} value={m}>{EXPENSE_METHOD_LABELS[m]}</option>)}
            </select>
          </FormField>
          <FormField id={id('hourMeter')} label="Horómetro">{text('hourMeter', { inputMode: 'decimal', placeholder: 'Horas del equipo' })}</FormField>
        </div>
        <FormField id={id('description')} label={isFuel ? 'Observaciones' : 'Detalle del trabajo'}>
          {text('description', { maxLength: 300, placeholder: isFuel ? 'Estación, tipo de combustible...' : 'Cambio de aceite y filtros...' })}
        </FormField>
        <label className="flex items-center gap-2 text-text-secondary cursor-pointer w-fit">
          <input type="checkbox" checked={values.payFromCash} disabled={isSubmitting || values.paymentMethod !== 'efectivo'}
            onChange={(e) => set('payFromCash', e.target.checked)} />
          Pagar con el efectivo de la caja abierta
        </label>
        {perLiter !== null && <p className="text-text-muted">Precio por litro: <strong className="text-text-primary">{formatCurrency(perLiter)}</strong></p>}
        <CashFormError message={error?.message ?? null} uncertain={error?.uncertain} />
        <div className="flex items-center gap-3">
          <Button type="submit" variant="primary" size="sm" disabled={isSubmitting} className="gap-1.5">
            {isSubmitting ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />}
            <span>{isFuel ? 'Guardar carga' : 'Guardar mantenimiento'}</span>
          </Button>
          {saved && <span role="status" className="text-emerald-400">Guardado. También figura en Gastos.</span>}
        </div>
      </form>
    </FormCard>
  );
};
