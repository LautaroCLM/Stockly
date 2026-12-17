import React, { useRef } from 'react';
import { AnimatePresence, m } from 'motion/react';
import { RouteId, NavSection } from '@/types';
import { X } from 'lucide-react';
import { SidebarUserCard } from './SidebarUserCard';
import { SidebarNavItem } from './SidebarNavItem';
import { SidebarCollapseToggle } from './SidebarCollapseToggle';
import { useIsDesktop } from './useIsDesktop';
import { SidebarPill } from './SidebarPill';
import { useUltraMode } from '@/lib/motion/useUltraMode';

interface SidebarProps {
  sections: NavSection[];
  activeRoute: RouteId;
  onNavigate: (routeId: RouteId) => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
  /** Preferencia de contraer el menú (solo íconos). En pantallas chicas se ignora. */
  collapsed: boolean;
  /** Contrae o expande el menú (flecha encima del perfil, solo en PC). */
  onToggleCollapsed: () => void;
  userName?: string;
  userEmail?: string;
  onSignOut?: () => void;
}


/** Al ocultar o mostrar un módulo desde Mis preferencias, la fila se pliega o despliega en vez de saltar. */
const COLLAPSE = {
  initial: { opacity: 0, height: 0 },
  animate: { opacity: 1, height: 'auto' },
  exit: { opacity: 0, height: 0 },
  transition: { duration: 0.22, ease: [0.22, 1, 0.36, 1] },
  style: { overflow: 'hidden' },
} as const;

export const Sidebar: React.FC<SidebarProps> = ({
  sections,
  activeRoute,
  onNavigate,
  isOpenMobile,
  onCloseMobile,
  collapsed,
  onToggleCollapsed,
  userName,
  userEmail,
  onSignOut,
}) => {
  // Contraído solo en PC: en pantallas chicas el menú es desplegable y siempre muestra los nombres
  const isDesktop = useIsDesktop();
  const compact = collapsed && isDesktop;
  // Modo ultra: el módulo activo se marca con una píldora que se estira al navegar
  const ultra = useUltraMode();
  const listRef = useRef<HTMLDivElement>(null);
  const layoutKey = `${compact}:${sections.map((s) => s.items.map((i) => i.id).join(',')).join('|')}`;
  const displayName = userName || (userEmail ? userEmail.split('@')[0] : 'Usuario');
  const avatarInitials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'US';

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
        className={`glass-shell fixed top-0 left-0 z-40 bg-surface border-r border-border flex flex-col overflow-hidden transition-[width,transform] duration-200 ease-out lg:translate-x-0 ${
          compact ? 'w-16' : 'w-64'
        } ${isOpenMobile ? 'translate-x-0' : '-translate-x-full'}`}
      >
        {/* Brand header */}
        <div
          className={`h-16 border-b border-border flex items-center shrink-0 ${
            compact ? 'justify-center px-0' : 'justify-between px-5'
          }`}
        >
          <div className="flex items-center gap-3">
            <img
              src="/stockly.png"
              alt="Logo de Stockly"
              className="w-8 h-8 rounded-lg object-contain shadow-md shadow-primary/20 shrink-0"
            />
            {!compact && (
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
            )}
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
        <nav
          aria-label="Módulos"
          // Contraído: la barra de scroll reserva lugar a ambos lados para que los íconos queden centrados
          className={`flex-1 overflow-y-auto overflow-x-hidden py-4 ${
            compact ? 'px-2 [scrollbar-gutter:stable_both-edges]' : 'px-3'
          }`}
        >
          <div ref={listRef} className="relative">
          {ultra && <SidebarPill containerRef={listRef} activeKey={activeRoute} layoutKey={layoutKey} />}
          <div className={`relative ${compact ? 'space-y-3' : 'space-y-6'}`}>
          <AnimatePresence initial={false}>
          {sections.map((section, index) => (
            <m.div key={section.title} className="space-y-1" {...COLLAPSE}>
              {compact ? (
                // Sin espacio para el título: una línea fina separa los grupos
                index > 0 && <div className="mx-2 mb-2 h-px bg-border" role="separator" />
              ) : (
                <div className="px-3 pb-1.5 text-[10px] font-semibold tracking-wider uppercase text-text-muted/80 whitespace-nowrap">
                  {section.title}
                </div>
              )}
              <AnimatePresence initial={false}>
              {section.items.map((item) => (
                <m.div key={item.id} {...COLLAPSE}>
                  <SidebarNavItem
                    item={item}
                    isActive={activeRoute === item.id}
                    compact={compact}
                    pill={ultra}
                    onSelect={() => {
                      onNavigate(item.id);
                      onCloseMobile();
                    }}
                  />
                </m.div>
              ))}
              </AnimatePresence>
            </m.div>
          ))}
          </AnimatePresence>
          </div>
          </div>
        </nav>

        <SidebarUserCard
          displayName={displayName}
          avatarInitials={avatarInitials}
          userEmail={userEmail}
          compact={compact}
          collapseToggle={
            <SidebarCollapseToggle
              collapsed={compact}
              onToggle={onToggleCollapsed}
              className={compact ? 'mb-1' : 'px-1 pb-2'}
            />
          }
          isPreferencesActive={activeRoute === 'mis-preferencias'}
          onOpenPreferences={() => {
            onNavigate('mis-preferencias');
            onCloseMobile();
          }}
          onSignOut={onSignOut}
        />
      </aside>
    </>
  );
};
