import React, { useRef } from 'react';
import { AnimatePresence, m } from 'motion/react';
import type { NavSection, RouteId } from '@/types';
import { useUltraMode } from '@/lib/motion/useUltraMode';
import { SidebarNavItem } from './SidebarNavItem';
import { SidebarPill } from './SidebarPill';

interface SidebarNavListProps {
  sections: NavSection[];
  activeRoute: RouteId;
  /** Solo íconos (la isla flotante): los grupos se separan con una línea en vez del título. */
  compact: boolean;
  onSelect: (routeId: RouteId) => void;
}

/** Al ocultar o mostrar un módulo desde Mis preferencias, la fila se pliega o despliega en vez de saltar. */
const COLLAPSE = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  style: { overflow: 'hidden' },
} as const;

/** Los módulos agrupados. La usan el menú lateral completo y la isla flotante (menú minimizado). */
export const SidebarNavList: React.FC<SidebarNavListProps> = ({ sections, activeRoute, compact, onSelect }) => {
  // Modo ultra: el módulo activo se marca con una píldora que se estira al navegar
  const ultra = useUltraMode();
  const listRef = useRef<HTMLDivElement>(null);
  const layoutKey = `${compact}:${sections.map((s) => s.items.map((i) => i.id).join(',')).join('|')}`;

  return (
    <div ref={listRef} className="relative">
      {ultra && <SidebarPill containerRef={listRef} activeKey={activeRoute} layoutKey={layoutKey} />}
      <div className={`relative ${compact ? 'space-y-2' : 'space-y-6'}`}>
        <AnimatePresence initial={false}>
          {sections.map((section, index) => (
            <m.div key={section.title} className="space-y-1" {...COLLAPSE}>
              {compact ? (
                // Sin espacio para el título: una línea fina separa los grupos
                index > 0 && <div className="mx-2.5 mb-2 h-px bg-border" role="separator" />
              ) : (
                <div className="px-3 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-text-muted/80 whitespace-nowrap">
                  {section.title}
                </div>
              )}
              <AnimatePresence initial={false}>
                {section.items.map((item) => (
                  <m.div key={item.id} {...COLLAPSE}>
                    <SidebarNavItem item={item} isActive={activeRoute === item.id} compact={compact} pill={ultra}
                      onSelect={() => onSelect(item.id)} />
                  </m.div>
                ))}
              </AnimatePresence>
            </m.div>
          ))}
        </AnimatePresence>
      </div>
    </div>
  );
};
