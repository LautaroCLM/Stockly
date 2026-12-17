import React, { useRef } from 'react';
import type { NavSection, RouteId } from '@/types';
import { SidebarNavList } from './SidebarNavList';
import { SidebarCollapseToggle } from './SidebarCollapseToggle';
import { edgeFadeMask, useScrollEdges } from './useScrollEdges';

interface SidebarIslandProps {
  sections: NavSection[];
  activeRoute: RouteId;
  onNavigate: (routeId: RouteId) => void;
  onExpand: () => void;
}

/**
 * Menú minimizado (solo en PC): el logo queda suelto arriba a la izquierda, a la altura de los botones
 * del encabezado, y los módulos van en una isla flotante centrada en la altura. Si no entran todos,
 * la isla se desplaza por dentro y esfuma el borde donde queda más.
 */
export const SidebarIsland: React.FC<SidebarIslandProps> = ({ sections, activeRoute, onNavigate, onExpand }) => {
  const scrollRef = useRef<HTMLElement>(null);
  const { more, update } = useScrollEdges(scrollRef);
  const mask = edgeFadeMask(more);

  return (
    <>
      <img src="/stockly.png" alt="Stockly"
        className="hidden lg:block fixed top-3 left-3 z-40 w-10 h-10 rounded-xl object-contain shadow-lg shadow-primary/25" />

      <aside aria-label="Menú"
        style={{ maxHeight: 'calc(100vh - 6.5rem - var(--statusbar-h))', top: 'calc(50% + 1.75rem - var(--statusbar-h) / 2)' }}
        className="sidebar-island glass-shell hidden lg:flex fixed left-3 z-40 -translate-y-1/2 w-14 flex-col rounded-[1.75rem] border border-border bg-surface/90 backdrop-blur-md shadow-xl shadow-black/30">
        <nav ref={scrollRef} aria-label="Módulos" onScroll={update}
          style={{ maskImage: mask, WebkitMaskImage: mask }}
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden px-1.5 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <SidebarNavList sections={sections} activeRoute={activeRoute} compact onSelect={onNavigate} />
        </nav>
        <div className="shrink-0 mx-2.5 h-px bg-border" role="separator" />
        <SidebarCollapseToggle collapsed onToggle={onExpand} className="justify-center py-1.5" />
      </aside>
    </>
  );
};
