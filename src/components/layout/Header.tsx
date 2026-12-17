import React, { useEffect, useRef } from 'react';
import { Company, RouteId } from '@/types';
import { TenantSwitcher } from '@/components/shared/TenantSwitcher';
import { Button } from '@/components/ui/Button';
import { AnimatePresence, m } from 'motion/react';
import { AnimatedCurrency } from '@/components/motion/AnimatedCurrency';
import { bumpElement } from '@/lib/motion/flash';
import { Menu, ShoppingCart } from 'lucide-react';
import { NoticesBell } from '@/features/avisos/components/NoticesBell';
import type { Notice } from '@/features/avisos/types';
import { HeaderSearch } from './HeaderSearch';
import { ConnectionBadge } from './ConnectionBadge';
import { ThemeToggle } from './ThemeToggle';
import { HeaderProfileMenu } from './HeaderProfileMenu';
import { CIRCLE, PILL } from './headerChip';
import { useScrolledPast } from './useScrolledPast';

interface HeaderProps {
  companies: Company[];
  activeCompany: Company;
  cartItemsCount?: number;
  cartTotal?: number;
  onSelectCompany: (company: Company) => void;
  onOpenMobileSidebar: () => void;
  onQuickSaleClick: () => void;
  /** Abre la búsqueda global (Ctrl+K). */
  onOpenSearch: () => void;
  onOpenCart?: () => void;
  /** Avisos de la campana (stock bajo, deudas viejas, caja abierta, etc.). */
  notices?: Notice[];
  onNoticeSelect?: (route: RouteId) => void;
  /** Contenido extra junto a la empresa (ej. depósito de esta PC). */
  contextSlot?: React.ReactNode;
  userName?: string;
  userEmail?: string;
  isPreferencesActive: boolean;
  onOpenPreferences: () => void;
  onSignOut?: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  companies,
  activeCompany,
  cartItemsCount = 0,
  cartTotal = 0,
  onSelectCompany,
  onOpenMobileSidebar,
  onQuickSaleClick,
  onOpenSearch,
  onOpenCart,
  notices = [],
  onNoticeSelect,
  contextSlot,
  userName,
  userEmail,
  isPreferencesActive,
  onOpenPreferences,
  onSignOut,
}) => {
  // El botón del carrito rebota cuando le suman un producto (no al cargar la pantalla)
  const cartButtonRef = useRef<HTMLButtonElement>(null);
  const previousCount = useRef(cartItemsCount);
  useEffect(() => {
    if (cartItemsCount > previousCount.current) bumpElement(cartButtonRef.current);
    previousCount.current = cartItemsCount;
  }, [cartItemsCount]);

  const scrolled = useScrolledPast();

  return (
    // Sin barra de fondo: cada control flota como pastilla o círculo. Al bajar la página aparece un
    // esfumado detrás (.header-float en index.css) para que el contenido no se mezcle con los botones.
    <header data-scrolled={scrolled || undefined}
      className="header-float sticky top-0 z-30 h-16 px-3 sm:px-4 lg:px-6 flex items-center justify-between gap-2 sm:gap-3">
      {/* Izquierda: menú (celular), empresa y depósito */}
      <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
        <button type="button" onClick={onOpenMobileSidebar} className={`${CIRCLE} lg:hidden`} aria-label="Abrir menú">
          <Menu size={18} />
        </button>
        <TenantSwitcher companies={companies} activeCompany={activeCompany} onSelectCompany={onSelectCompany} />
        {contextSlot}
      </div>

      {/* Centro: búsqueda global */}
      <div className="header-search hidden md:flex items-center flex-1 min-w-[2.5rem] max-w-md mx-2">
        <HeaderSearch onOpen={onOpenSearch} />
      </div>

      {/* Derecha: venta, carrito, tema, avisos, conexión y perfil */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        <Button variant="primary" size="sm" onClick={onQuickSaleClick}
          className="hidden xl:inline-flex items-center gap-1.5 h-10 px-4 rounded-full shadow-md shadow-primary/25">
          <span>Nueva Venta</span>
        </Button>

        {onOpenCart && (
          // Vacío es un círculo; con productos se estira a pastilla y muestra el total
          <button ref={cartButtonRef} type="button" data-cart-target onClick={onOpenCart} title="Abrir carrito de venta"
            aria-label={cartItemsCount > 0 ? `Carrito: ${cartItemsCount} productos` : 'Carrito vacío'}
            className={cartItemsCount > 0
              ? `${PILL} flex items-center gap-2 px-3.5 text-xs font-semibold !bg-primary/15 !border-primary/40 text-primary-light`
              : CIRCLE}>
            <span className="relative flex">
              <ShoppingCart size={16} />
              <AnimatePresence initial={false}>
                {cartItemsCount > 0 && (
                  <m.span key="badge" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }}
                    transition={{ type: 'spring', stiffness: 520, damping: 22 }}
                    className="absolute -top-1.5 -right-2 min-w-4 h-4 px-1 rounded-full bg-primary text-white text-micro font-bold flex items-center justify-center overflow-hidden">
                    {/* El número sube desde abajo cada vez que cambia */}
                    <m.span key={cartItemsCount} initial={{ y: 8, opacity: 0 }} animate={{ y: 0, opacity: 1 }}
                      transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}>
                      {cartItemsCount}
                    </m.span>
                  </m.span>
                )}
              </AnimatePresence>
            </span>
            {cartItemsCount > 0 && (
              <AnimatedCurrency value={cartTotal} className="tabular-nums font-bold text-text-primary hidden xl:inline" />
            )}
          </button>
        )}

        <ThemeToggle />
        <NoticesBell companyId={activeCompany.id} notices={notices} onSelect={(route) => onNoticeSelect?.(route)} />
        <ConnectionBadge />
        <HeaderProfileMenu userName={userName} userEmail={userEmail} isPreferencesActive={isPreferencesActive}
          onOpenPreferences={onOpenPreferences} onSignOut={onSignOut} />
      </div>
    </header>
  );
};
