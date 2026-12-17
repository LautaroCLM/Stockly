import React from 'react';
import { RouteId, NavSection } from '@/types';
import { X } from 'lucide-react';
import { SidebarNavList } from './SidebarNavList';
import { SidebarIsland } from './SidebarIsland';
import { SidebarCollapseToggle } from './SidebarCollapseToggle';
import { useIsDesktop } from './useIsDesktop';

interface SidebarProps {
  sections: NavSection[];
  activeRoute: RouteId;
  onNavigate: (routeId: RouteId) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  /** Preferencia de contraer el menú (solo íconos). En pantallas chicas se ignora. */
  collapsed: boolean;
  /** Contrae o expande el menú (flecha al pie, solo en PC). */
  onToggleCollapsed: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({
  sections,
  activeRoute,
  onNavigate,
  isOpenMobile,
  onCloseMobile,
  collapsed,
  onToggleCollapsed,
}) => {
  // Contraído solo en PC: en pantallas chicas el menú es desplegable y siempre muestra los nombres
  const isDesktop = useIsDesktop();
  const compact = collapsed && isDesktop;

  // Minimizado en PC: isla flotante en vez del panel
  if (compact) {
    return <SidebarIsland sections={sections} activeRoute={activeRoute} onNavigate={onNavigate} onExpand={onToggleCollapsed} />;
  }

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 bg-black/70 backdrop-blur-sm z-40 lg:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        style={{ bottom: 'var(--statusbar-h)' }}
        className={`glass-shell fixed top-0 left-0 z-40 w-64 bg-surface border-r border-border flex flex-col overflow-hidden transition-transform duration-200 ease-out lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Brand header */}
        <div className="h-16 border-b border-border flex items-center justify-between px-5 shrink-0">
          <div className="flex items-center gap-3">
            <img
              src="/stockly.png"
              alt="Logo de Stockly"
              className="w-8 h-8 rounded-lg object-contain shadow-md shadow-primary/20 shrink-0"
            />
            <div className="flex flex-col whitespace-nowrap">
                <div className="flex items-center gap-1.5">
                  <span className="font-brand font-bold text-lg tracking-tight text-text-primary">
                    Stockly
                  </span>
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-pulse" />
                </div>
                <span className="text-[10px] text-text-muted font-mono tracking-wider uppercase">
                  Enterprise SaaS
                </span>
            </div>
          </div>

          <button
            onClick={onCloseMobile}
            className="lg:hidden text-text-muted hover:text-text-primary p-1"
            aria-label="Cerrar menú"
          >
            <X size={18} />
          </button>
        </div>

        {/* Navigation list */}
        <nav aria-label="Módulos" className="flex-1 overflow-y-auto overflow-x-hidden py-4 px-3">
          <SidebarNavList sections={sections} activeRoute={activeRoute} compact={false}
            onSelect={(id) => { onNavigate(id); onCloseMobile(); }} />
        </nav>

        {/* Pie: la flecha para contraer o expandir (el perfil está arriba a la derecha, en el encabezado) */}
        <div className="hidden lg:block py-3 border-t border-border shrink-0">
          <SidebarCollapseToggle collapsed={false} onToggle={onToggleCollapsed} className="px-3" />
        </div>
      </aside>
    </>
  );
};
