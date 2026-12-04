import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { useAuth } from '@/features/auth/hooks/useAuth';
import { fetchMyPlatformAccess } from '../api/myAccessApi';
import type { MyPlatformAccess } from '../types';

/** Cada cuánto se vuelve a consultar el estado (además de al volver a la ventana). */
const REFRESH_MS = 2 * 60 * 1000;

interface PlatformAccessValue {
  /** null mientras carga o si no se pudo consultar (la base bloquea igual). */
  access: MyPlatformAccess | null;
  isLoading: boolean;
  refresh: () => Promise<void>;
}

const PlatformAccessContext = createContext<PlatformAccessValue>({
  access: null,
  isLoading: false,
  refresh: async () => undefined,
});

/**
 * Estado de plataforma de quien usa la app. Solo decide qué pantalla mostrar: el bloqueo
 * real lo aplica la base, así que si la consulta falla no se bloquea la interfaz.
 */
export const PlatformAccessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const userId = useAuth().user?.id ?? null;
  const [access, setAccess] = useState<MyPlatformAccess | null>(null);
  const [isLoading, setIsLoading] = useState(Boolean(userId));

  const refresh = useCallback(async () => {
    if (!userId) {
      setAccess(null);
      setIsLoading(false);
      return;
    }
    try {
      setAccess(await fetchMyPlatformAccess());
    } catch {
      // Sin datos: se mantiene lo último conocido.
    } finally {
      setIsLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    setAccess(null);
    setIsLoading(Boolean(userId));
    void refresh();
    if (!userId) return;
    const timer = window.setInterval(() => void refresh(), REFRESH_MS);
    const onFocus = () => void refresh();
    window.addEventListener('focus', onFocus);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
    };
  }, [userId, refresh]);

  const value = useMemo(() => ({ access, isLoading, refresh }), [access, isLoading, refresh]);
  return <PlatformAccessContext.Provider value={value}>{children}</PlatformAccessContext.Provider>;
};

export function usePlatformAccess(): PlatformAccessValue {
  return useContext(PlatformAccessContext);
}

/** ¿Quien usa la app es super-admin? Solo para mostrar el panel: la base lo vuelve a verificar. */
export function useIsPlatformAdmin(): boolean {
  return usePlatformAccess().access?.isPlatformAdmin === true;
}
