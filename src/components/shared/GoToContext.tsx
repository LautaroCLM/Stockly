import React, { createContext, useContext, useMemo } from 'react';
import type { NavSection, RouteId } from '@/types';

interface GoTo {
  /** Abre otra pantalla. */
  goTo: (route: RouteId) => void;
  /** ¿Esta persona puede entrar a esa pantalla? (permisos; las ocultas por preferencia sí cuentan). */
  canGo: (route: RouteId) => boolean;
}

const Ctx = createContext<GoTo>({ goTo: () => undefined, canGo: () => false });

/** Permite que las guías de pantalla vacía lleven a otra pantalla sin pasar props por toda la app. */
export const GoToProvider: React.FC<{ onNavigate: (route: RouteId) => void; permitted: readonly NavSection[]; children: React.ReactNode }> = ({
  onNavigate, permitted, children,
}) => {
  const value = useMemo<GoTo>(() => {
    const allowed = new Set(permitted.flatMap((s) => s.items.map((i) => i.id)));
    return { goTo: onNavigate, canGo: (route) => allowed.has(route) };
  }, [onNavigate, permitted]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
};

export const useGoTo = (): GoTo => useContext(Ctx);
