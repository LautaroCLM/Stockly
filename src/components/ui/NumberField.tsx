import React, { useState } from 'react';
import { parseDraftNumber, type DraftNumberRules } from '@/lib/numberInput/parseDraftNumber';

type NativeProps = Omit<React.InputHTMLAttributes<HTMLInputElement>, 'value' | 'onChange' | 'type' | 'min' | 'max'>;

export interface NumberFieldProps extends NativeProps, DraftNumberRules {
  value: number;
  /** Se llama recién al apretar Enter o salir del campo, con un número válido. */
  onCommit: (value: number) => void;
}

/**
 * Campo numérico con borrador: mientras se escribe se puede borrar todo y poner otro número;
 * se aplica con Enter o al salir del campo. Escape o dejarlo vacío vuelve al valor anterior.
 */
export const NumberField: React.FC<NumberFieldProps> = ({ value, onCommit, min, max, integer, onBlur, onKeyDown, ...rest }) => {
  const [draft, setDraft] = useState<string | null>(null);

  const commit = () => {
    if (draft === null) return;
    const next = parseDraftNumber(draft, { min, max, integer });
    setDraft(null);
    if (next !== null && next !== value) onCommit(next);
  };

  return (
    <input
      {...rest}
      type="text"
      inputMode={integer ? 'numeric' : 'decimal'}
      autoComplete="off"
      value={draft ?? String(value)}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={(e) => { commit(); onBlur?.(e); }}
      onKeyDown={(e) => {
        if (e.key === 'Enter') { e.preventDefault(); commit(); }
        else if (e.key === 'Escape' && draft !== null) { e.stopPropagation(); setDraft(null); }
        onKeyDown?.(e);
      }}
    />
  );
};
