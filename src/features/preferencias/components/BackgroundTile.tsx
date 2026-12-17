import React from 'react';

interface BackgroundTileProps {
  label: string;
  selected: boolean;
  onSelect: () => void;
  /** Contenido de la miniatura: una imagen o un ícono. */
  children: React.ReactNode;
  dashed?: boolean;
}

/** Miniatura elegible del selector de fondos. */
export const BackgroundTile: React.FC<BackgroundTileProps> = ({ label, selected, onSelect, children, dashed = false }) => (
  <button type="button" role="radio" aria-checked={selected} onClick={onSelect} className="group text-left space-y-1">
    <span className={`relative block aspect-[16/10] rounded-lg overflow-hidden border transition-[border-color,box-shadow] duration-150 ${
      selected ? 'border-primary ring-2 ring-primary/40' : `${dashed ? 'border-dashed' : ''} border-border group-hover:border-primary/50`
    }`}>
      {children}
    </span>
    <span className={`block text-[11px] truncate ${selected ? 'text-text-primary font-semibold' : 'text-text-muted'}`}>{label}</span>
  </button>
);
