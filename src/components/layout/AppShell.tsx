import React, { useState } from 'react';
import { RouteId, Company, NavSection } from '@/types';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import type { Notice } from '@/features/avisos/types';
import { withCartBadge } from './navSections';
import { StatusBar } from './StatusBar';
import { useFullscreen } from './useFullscreen';
import { useSidebarCollapsed } from './useSidebarCollapsed';

interface AppShellProps {
  sections: NavSection[];
  activeRoute: RouteId;
  onNavigate: (routeId: RouteId) => void;
  companies: Company[];
  activeCompany: Company;
  onSelectCompany: (company: Company) => void;
  cartItemsCount?: number;
  cartTotal?: number;
  onOpenCart?: () => void;
  /** Abre la búsqueda global (Ctrl+K). */
  onOpenSearch: () => void;
  userName?: string;
  userEmail?: string;
  onSignOut?: () => void;
  /** Productos activos en o bajo su stock mínimo (alerta del header). */
  notices?: Notice[];
  /** Contenido extra del encabezado junto a la empresa. */
  headerContext?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  sections,
  activeRoute,
  onNavigate,
  companies,
  activeCompany,
  onSelectCompany,
  cartItemsCount = 0,
  cartTotal = 0,
  onOpenCart,
  onOpenSearch,
  userName,
  userEmail,
  onSignOut,
  notices = [],
  children,
  headerContext,
}) => {
  const [isOpenMobile, setIsOpenMobile] = useState(false);
  // En PC el menú se puede minimizar a una isla flotante de íconos (flecha al pie o Ctrl+B)
  const sidebar = useSidebarCollapsed();
  // En pantalla completa real (F11) se muestran la conexión, la fecha y la hora en pastillas al pie
  const isFullscreen = useFullscreen();

  return (
    <div className="app-shell min-h-screen bg-bg text-text-primary flex">
      {/* Fondo ambiental del modo ultra (detrás del vidrio); en los otros modos no se muestra */}
      <div className="ultra-ambient" aria-hidden />
      {/* Sidebar navigation */}
      <Sidebar
        sections={withCartBadge(sections, cartItemsCount)}
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        collapsed={sidebar.collapsed}
        onToggleCollapsed={sidebar.toggle}
      />

      {/* Main content wrapper */}
      <div
        className={`flex-1 flex flex-col min-w-0 transition-[padding] duration-200 ease-out ${
          sidebar.collapsed ? 'lg:pl-20' : 'lg:pl-64'
        }`}
      >
        <Header
          companies={companies}
          activeCompany={activeCompany}
          onSelectCompany={onSelectCompany}
          onOpenMobileSidebar={() => setIsOpenMobile(true)}
          onQuickSaleClick={() => onNavigate('inventario')}
          onOpenSearch={onOpenSearch}
          cartItemsCount={cartItemsCount}
          cartTotal={cartTotal}
          onOpenCart={onOpenCart}
          notices={notices}
          onNoticeSelect={onNavigate}
          contextSlot={headerContext}
          userName={userName}
          userEmail={userEmail}
          isPreferencesActive={activeRoute === 'mis-preferencias'}
          onOpenPreferences={() => onNavigate('mis-preferencias')}
          onSignOut={onSignOut}
        />

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          {children}
        </main>
        {/* Pantalla completa (F11): conexión, fecha y hora en pastillas al pie */}
        {isFullscreen && <StatusBar />}
      </div>
    </div>
  );
};
