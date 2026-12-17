import React from 'react';
import { Search } from 'lucide-react';
import { PILL } from './headerChip';

/** Mac usa Cmd; el resto, Ctrl. */
const isMac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/** Botón del encabezado que abre la búsqueda global (también con Ctrl+K desde cualquier pantalla). */
export const HeaderSearch: React.FC<{ onOpen: () => void }> = ({ onOpen }) => (
  <button type="button" onClick={onOpen} aria-label="Buscar en Stockly (Ctrl+K)"
    className={`${PILL} w-full pl-4 pr-2 flex items-center gap-2 text-xs text-text-muted`}>
    <Search size={14} className="shrink-0" />
    <span className="search-label flex-1 min-w-0 text-left truncate">Buscar productos, clientes, ventas…</span>
    <kbd className="hidden lg:inline shrink-0 text-tiny font-medium border border-border rounded-full px-2 py-0.5 bg-surface/60">
      {isMac ? '⌘' : 'Ctrl'} K
    </kbd>
  </button>
);
