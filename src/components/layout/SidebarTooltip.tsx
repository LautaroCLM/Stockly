import React, { useState } from 'react';
import { createPortal } from 'react-dom';

interface SidebarTooltipProps {
  label: string;
  /** Solo con el menú contraído: expandido, el texto ya está a la vista. */
  enabled: boolean;
  children: React.ReactNode;
}

/**
 * Nombre del módulo a la derecha del ícono, al pasar el mouse o enfocar con el teclado.
 * Se dibuja fuera del menú (portal) porque la lista de módulos recorta lo que sobresale.
 */
export const SidebarTooltip: React.FC<SidebarTooltipProps> = ({ label, enabled, children }) => {
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);

  if (!enabled) return <>{children}</>;

  const show = (e: React.SyntheticEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setPosition({ top: rect.top + rect.height / 2, left: rect.right + 10 });
  };
  const hide = () => setPosition(null);

  return (
    <div onMouseEnter={show} onMouseLeave={hide} onFocus={show} onBlur={hide}>
      {children}
      {position &&
        createPortal(
          <div
            role="tooltip"
            style={{ top: position.top, left: position.left }}
            className="fixed z-50 -translate-y-1/2 pointer-events-none whitespace-nowrap px-2.5 py-1.5 rounded-md bg-surface-3 border border-border text-xs font-medium text-text-primary shadow-lg"
          >
            {label}
          </div>,
          document.body,
        )}
    </div>
  );
};
