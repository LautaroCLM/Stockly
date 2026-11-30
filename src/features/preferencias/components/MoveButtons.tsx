import React from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { Direction } from '../menuOrder';

interface MoveButtonsProps {
  /** Nombre de lo que se mueve, para los lectores de pantalla ("Inventario"). */
  label: string;
  canUp: boolean;
  canDown: boolean;
  disabled: boolean;
  onMove: (direction: Direction) => void;
}

const BUTTON = 'p-1 rounded-md text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors disabled:opacity-30 disabled:hover:bg-transparent disabled:hover:text-text-muted disabled:cursor-default';

/** Flechas para subir o bajar un grupo o un módulo en el menú. */
export const MoveButtons: React.FC<MoveButtonsProps> = ({ label, canUp, canDown, disabled, onMove }) => (
  <span className="flex items-center shrink-0">
    <button type="button" className={BUTTON} disabled={disabled || !canUp} onClick={() => onMove('up')} aria-label={`Subir ${label}`}>
      <ChevronUp size={16} />
    </button>
    <button type="button" className={BUTTON} disabled={disabled || !canDown} onClick={() => onMove('down')} aria-label={`Bajar ${label}`}>
      <ChevronDown size={16} />
    </button>
  </span>
);
