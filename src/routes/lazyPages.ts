import { lazy, type ComponentType, type LazyExoticComponent } from 'react';

const RELOAD_FLAG = 'stockly_chunk_reload';

/**
 * Carga una pantalla recién cuando se abre. Si el archivo no se puede descargar (por ejemplo, la app
 * se actualizó y el archivo viejo ya no existe), recarga la página una vez para tomar la versión nueva;
 * si vuelve a fallar, el error llega a la pantalla de error con el botón de reintentar.
 */
function lazyPage<K extends string, P>(
  load: () => Promise<Record<K, ComponentType<P>>>,
  name: K
): LazyExoticComponent<ComponentType<P>> & { preload: () => void } {
  const factory = () =>
    load()
      .then((module) => {
        try { sessionStorage.removeItem(RELOAD_FLAG); } catch { /* sin almacenamiento: no pasa nada */ }
        return { default: module[name] };
      })
      .catch((error: unknown) => {
        let alreadyReloaded = true;
        try { alreadyReloaded = sessionStorage.getItem(RELOAD_FLAG) === '1'; } catch { /* sin almacenamiento */ }
        if (!alreadyReloaded) {
          try { sessionStorage.setItem(RELOAD_FLAG, '1'); } catch { /* sin almacenamiento */ }
          window.location.reload();
          return new Promise<never>(() => undefined); // la página se está recargando
        }
        throw error;
      });
  const component = lazy(factory) as LazyExoticComponent<ComponentType<P>> & { preload: () => void };
  component.preload = () => { void load().catch(() => undefined); };
  return component;
}

export const DashboardPage = lazyPage(() => import('@/features/dashboard/DashboardPage'), 'DashboardPage');
export const VentasPage = lazyPage(() => import('@/features/ventas/VentasPage'), 'VentasPage');
export const DocumentosPage = lazyPage(() => import('@/features/documentos/DocumentosPage'), 'DocumentosPage');
export const PreciosScreen = lazyPage(() => import('@/features/precios/PreciosScreen'), 'PreciosScreen');
export const ComidasPage = lazyPage(() => import('@/features/comidas/ComidasPage'), 'ComidasPage');
export const HistorialStockPage = lazyPage(() => import('@/features/historial/HistorialStockPage'), 'HistorialStockPage');
export const PlataformaPage = lazyPage(() => import('@/features/plataforma/PlataformaPage'), 'PlataformaPage');
export const AuditLogPage = lazyPage(() => import('@/features/auditoria/AuditLogPage'), 'AuditLogPage');
export const CajaPage = lazyPage(() => import('@/features/caja/CajaPage'), 'CajaPage');
export const FinanzasPage = lazyPage(() => import('@/features/finanzas/FinanzasPage'), 'FinanzasPage');
export const GastosPage = lazyPage(() => import('@/features/gastos/GastosPage'), 'GastosPage');
export const CobrosPagosPage = lazyPage(() => import('@/features/cobros/CobrosPagosPage'), 'CobrosPagosPage');
export const InformesPage = lazyPage(() => import('@/features/informes/InformesPage'), 'InformesPage');
export const MaquinasPage = lazyPage(() => import('@/features/maquinas/MaquinasPage'), 'MaquinasPage');
export const ServiciosPage = lazyPage(() => import('@/features/servicios/ServiciosPage'), 'ServiciosPage');
export const EmpleadosPage = lazyPage(() => import('@/features/empleados/EmpleadosPage'), 'EmpleadosPage');
export const FichajePage = lazyPage(() => import('@/features/empleados/FichajePage'), 'FichajePage');
export const PermisosPage = lazyPage(() => import('@/features/permisos/PermisosPage'), 'PermisosPage');
export const PreferenciasPage = lazyPage(() => import('@/features/preferencias/PreferenciasPage'), 'PreferenciasPage');
export const ProveedoresPage = lazyPage(() => import('@/features/proveedores/components/ProveedoresPage'), 'ProveedoresPage');
export const ClientesPage = lazyPage(() => import('@/features/clientes/components/ClientesPage'), 'ClientesPage');
export const ComprasPage = lazyPage(() => import('@/features/compras/components/ComprasPage'), 'ComprasPage');
export const MembersPage = lazyPage(() => import('@/features/companies/components/MembersPage'), 'MembersPage');
export const CompanySettingsPage = lazyPage(() => import('@/features/companies/components/CompanySettingsPage'), 'CompanySettingsPage');

const ALL_PAGES = [
  DashboardPage, VentasPage, CajaPage, ClientesPage, ComprasPage, ProveedoresPage, DocumentosPage, PreciosScreen, ComidasPage,
  HistorialStockPage, FinanzasPage, GastosPage, CobrosPagosPage, InformesPage, MaquinasPage, ServiciosPage, EmpleadosPage, FichajePage,
  PermisosPage, PreferenciasPage, AuditLogPage, MembersPage, CompanySettingsPage,
];

/**
 * Con la app ya funcionando y el equipo desocupado, baja el resto de las pantallas de a una
 * para que abrirlas después sea instantáneo. No lo hace con "ahorro de datos" ni conexión muy lenta.
 */
export function preloadPagesWhenIdle(): void {
  const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (connection?.saveData || connection?.effectiveType === 'slow-2g' || connection?.effectiveType === '2g') return;
  const idle: (cb: () => void) => void = 'requestIdleCallback' in window
    ? (cb) => window.requestIdleCallback(cb, { timeout: 5000 })
    : (cb) => window.setTimeout(cb, 2000);
  let index = 0;
  const next = () => {
    const page = ALL_PAGES[index++];
    if (!page) return;
    page.preload();
    idle(next);
  };
  window.setTimeout(() => idle(next), 3000);
}
