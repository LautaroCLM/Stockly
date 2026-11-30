import React, { useMemo, useState } from 'react';
import { Search } from 'lucide-react';
import { CASH_FIELD_CLASS } from '@/features/caja/components/CashModalShell';

export interface ItemOption {
  key: string;
  label: string;
  hint?: string;
}

interface Props {
  options: readonly ItemOption[];
  placeholder: string;
  label: string;
  onPick: (key: string) => void;
  disabled?: boolean;
}

const MAX_SHOWN = 8;

const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

/** Buscador para elegir un producto o combo de una lista larga: escribís y tocás el resultado. */
export const ItemSearch: React.FC<Props> = ({ options, placeholder, label, onPick, disabled }) => {
  const [query, setQuery] = useState('');
  const matches = useMemo(() => {
    const q = normalize(query);
    if (!q) return [];
    return options.filter((o) => normalize(o.label).includes(q) || normalize(o.hint ?? '').includes(q)).slice(0, MAX_SHOWN);
  }, [options, query]);

  return (
    <div className="relative">
      <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-text-muted pointer-events-none" />
      <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} disabled={disabled}
        placeholder={placeholder} aria-label={label} className={`${CASH_FIELD_CLASS} pl-9`} />
      {query.trim() !== '' && (
        <ul className="absolute z-20 mt-1 w-full rounded-lg border border-border bg-surface shadow-xl max-h-64 overflow-y-auto">
          {matches.length === 0 && <li className="px-3 py-2 text-xs text-text-muted">No hay resultados para "{query}".</li>}
          {matches.map((o) => (
            <li key={o.key}>
              <button type="button" className="w-full px-3 py-2 text-left text-xs hover:bg-surface-2 flex justify-between gap-3"
                onClick={() => { onPick(o.key); setQuery(''); }}>
                <span className="text-text-primary truncate">{o.label}</span>
                {o.hint && <span className="text-text-muted shrink-0">{o.hint}</span>}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};
