import React from 'react';
import { BUSINESS_TYPES, type BusinessType } from '../businessTypes';

interface Props {
  value: BusinessType;
  onChange: (value: BusinessType) => void;
  disabled?: boolean;
}

/** Tipo de negocio: elige qué módulos se ven por defecto en el menú. Se puede cambiar cuando se quiera. */
export const BusinessTypePicker: React.FC<Props> = ({ value, onChange, disabled }) => (
  <div role="radiogroup" aria-label="Tipo de negocio" className="grid grid-cols-1 sm:grid-cols-2 gap-2">
    {BUSINESS_TYPES.map((type) => (
      <button key={type.id} type="button" role="radio" aria-checked={value === type.id} disabled={disabled} onClick={() => onChange(type.id)}
        className={`text-left rounded-lg border p-2.5 transition-colors disabled:opacity-60 ${value === type.id ? 'border-primary bg-primary/10' : 'border-border bg-surface-2 hover:border-primary/50'}`}>
        <span className="block text-xs font-semibold text-text-primary">{type.label}</span>
        <span className="block text-[11px] text-text-muted leading-snug">{type.description}</span>
      </button>
    ))}
  </div>
);
