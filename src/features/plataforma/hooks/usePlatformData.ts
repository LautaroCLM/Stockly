import { useCallback, useEffect, useRef, useState } from 'react';
import { toUserMessage } from '@/lib/errorMessages';
import { fetchPlatformCompanies, fetchPlatformMembers, fetchPlatformUsers } from '../api/platformApi';
import type { PlatformCompany, PlatformMember, PlatformUser } from '../types';

export interface PlatformData {
  companies: PlatformCompany[];
  members: PlatformMember[];
  users: PlatformUser[];
  isLoading: boolean;
  error: string | null;
  reload: () => Promise<void>;
  /** Ejecuta una acción del panel y recarga los datos; devuelve el error para el diálogo. */
  run: (action: () => Promise<void>) => Promise<string | null>;
}

/** Empresas, miembros y usuarios de toda la plataforma (solo super-admin; la base lo verifica). */
export function usePlatformData(): PlatformData {
  const [companies, setCompanies] = useState<PlatformCompany[]>([]);
  const [members, setMembers] = useState<PlatformMember[]>([]);
  const [users, setUsers] = useState<PlatformUser[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const mounted = useRef(true);

  const reload = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [nextCompanies, nextMembers, nextUsers] = await Promise.all([
        fetchPlatformCompanies(),
        fetchPlatformMembers(),
        fetchPlatformUsers(),
      ]);
      if (!mounted.current) return;
      setCompanies(nextCompanies);
      setMembers(nextMembers);
      setUsers(nextUsers);
    } catch (err) {
      if (mounted.current) setError(toUserMessage(err, 'No se pudo cargar el panel de plataforma.'));
    } finally {
      if (mounted.current) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    mounted.current = true;
    void reload();
    return () => {
      mounted.current = false;
    };
  }, [reload]);

  const run = useCallback(
    async (action: () => Promise<void>) => {
      try {
        await action();
      } catch (err) {
        return toUserMessage(err, 'No se pudo completar la operación.');
      }
      await reload();
      return null;
    },
    [reload]
  );

  return { companies, members, users, isLoading, error, reload, run };
}
