import React, { useState } from 'react';
import { RouteId, Company, NavSection } from '@/types';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import type { Notice } from '@/features/avisos/types';
import { withCartBadge } from './navSections';
import { StatusBar } from './StatusBar';
import { useFullscreen } from './useFullscreen';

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
  /** Búsqueda de productos desde el encabezado. */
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
  // En pantalla completa real (F11) se muestra la barra de estado; se reserva su lugar abajo
  const isFullscreen = useFullscreen();

  return (
    <div className="min-h-screen bg-bg text-text-primary flex" style={{ paddingBottom: 'var(--statusbar-h)' }}>
      {/* Sidebar navigation */}
      <Sidebar
        sections={withCartBadge(sections, cartItemsCount)}
        activeRoute={activeRoute}
        onNavigate={onNavigate}
        isOpenMobile={isOpenMobile}
        onCloseMobile={() => setIsOpenMobile(false)}
        userName={userName}
        userEmail={userEmail}
        onSignOut={onSignOut}
      />

      {/* Main content wrapper */}
      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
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
        />

        <main className="flex-1 p-4 lg:p-6 overflow-y-auto">
          {children}
        </main>
      </div>
      {isFullscreen && <StatusBar />}
    </div>
  );
};
