import React from 'react';
import { ChevronLeft } from 'lucide-react';
import { SidebarTooltip } from './SidebarTooltip';

interface SidebarCollapseToggleProps {
  collapsed: boolean;
  onToggle: () => void;
  /** Espaciado según dónde se ubique (el bloque del perfil cambia entre contraído y expandido). */
  className?: string;
}

/**
 * Flecha debajo de la línea gris y encima del perfil que contrae o expande el menú (solo en PC).
 * Queda en el mismo lugar en los dos estados, centrada sobre el avatar del menú contraído;
 * al contraer, la flecha gira para apuntar hacia afuera.
 */
export const SidebarCollapseToggle: React.FC<SidebarCollapseToggleProps> = ({ collapsed, onToggle, className = '' }) => {
  const label = collapsed ? 'Expandir menú' : 'Contraer menú';

  return (
    <div className={`hidden lg:flex shrink-0 ${className}`}>
      <SidebarTooltip label={`${label} (Ctrl+B)`} enabled>
        <button
          type="button"
          onClick={onToggle}
          aria-label={label}
          aria-expanded={!collapsed}
          className="w-8 h-8 flex items-center justify-center rounded-md text-text-muted hover:text-text-primary hover:bg-surface-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50"
        >
          <ChevronLeft
            size={16}
            className={`transition-transform duration-200 ease-out ${collapsed ? 'rotate-180' : ''}`}
          />
        </button>
      </SidebarTooltip>
    </div>
  );
};
