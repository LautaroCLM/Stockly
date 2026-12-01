import type { Company } from '@/types';

const STORAGE_PREFIX = 'stockly_active_company_id_v2:';
/** Clave de antes (una sola para todos los usuarios): se lee una vez como respaldo y se descarta. */
const LEGACY_KEY = 'stockly_active_company_id_v1';

/**
 * La última empresa se recuerda por usuario (dos cuentas en la misma PC no se pisan) y se conserva
 * al cerrar sesión o la app: al volver a entrar se abre la misma empresa.
 */
const keyFor = (userId: string) => `${STORAGE_PREFIX}${userId}`;

// El navegador puede bloquear localStorage (modo privado, permisos): nunca debe romper la app

export function readSavedCompanyId(userId: string): string | null {
  try {
    return localStorage.getItem(keyFor(userId)) ?? localStorage.getItem(LEGACY_KEY);
  } catch {
    return null;
  }
}

export function saveActiveCompanyId(userId: string, companyId: string): void {
  try {
    localStorage.setItem(keyFor(userId), companyId);
    localStorage.removeItem(LEGACY_KEY);
  } catch {
    // Sin persistencia: se vuelve a elegir la primera empresa la próxima vez
  }
}

/** Solo cuando el usuario ya no tiene ninguna empresa. */
export function clearActiveCompanyId(userId: string): void {
  try {
    localStorage.removeItem(keyFor(userId));
  } catch {
    // Nada que limpiar
  }
}

/**
 * Empresa a activar, solo entre las que el servidor confirmó para el usuario:
 * la preferida (recién creada o canjeada), si no la guardada, si no la primera.
 */
export function pickActiveCompany(list: Company[], preferredId?: string, savedId?: string | null): Company | null {
  if (list.length === 0) return null;
  return (
    (preferredId ? list.find((c) => c.id === preferredId) : undefined) ??
    (savedId ? list.find((c) => c.id === savedId) : undefined) ??
    list[0]
  );
}
