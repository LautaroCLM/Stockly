import type { RouteId } from '@/types';

export type BusinessType = 'general' | 'kiosco' | 'ferreteria' | 'gastronomia' | 'constructora' | 'todo';

export interface BusinessTypeInfo {
  id: BusinessType;
  label: string;
  description: string;
  /** Módulos que NO se ven por defecto en el menú (cada persona puede mostrarlos). Es solo visual: no cambia permisos. */
  hiddenRoutes: readonly RouteId[];
}

/**
 * Packs de módulos visibles según el tipo de negocio. Para agregar o ajustar uno alcanza con editar esta lista:
 * el resto de la app lee de acá. "general" es lo de siempre (Comidas, Atmosférico y Municipio vienen ocultos).
 */
export const BUSINESS_TYPES: readonly BusinessTypeInfo[] = [
  {
    id: 'general',
    label: 'Comercio en general',
    description: 'Ventas, stock, compras, cobros y finanzas. Los módulos especiales (Comidas, Atmosférico, Municipio) quedan para activar si los usás.',
    hiddenRoutes: ['atmosferico', 'municipio', 'comidas'],
  },
  {
    id: 'kiosco',
    label: 'Kiosco o almacén',
    description: 'Venta rápida de mostrador (botones y lector de códigos) y stock. Sin Máquinas, Atmosférico ni Municipio.',
    hiddenRoutes: ['maquinas', 'atmosferico', 'municipio'],
  },
  {
    id: 'ferreteria',
    label: 'Ferretería o corralón',
    description: 'Venta, stock, compras a proveedores y presupuestos. Sin Máquinas, Atmosférico, Municipio ni Comidas.',
    hiddenRoutes: ['maquinas', 'atmosferico', 'municipio', 'comidas'],
  },
  {
    id: 'gastronomia',
    label: 'Gastronomía',
    description: 'Incluye Comidas y Mostrador (comanda a cocina). Sin Máquinas, Atmosférico ni Municipio.',
    hiddenRoutes: ['maquinas', 'atmosferico', 'municipio'],
  },
  {
    id: 'constructora',
    label: 'Constructora o servicios',
    description: 'Incluye Máquinas, Atmosférico y Municipio (cuenta de organismos públicos). Sin Comidas.',
    hiddenRoutes: ['comidas'],
  },
  {
    id: 'todo',
    label: 'Todos los módulos',
    description: 'Se ve todo el sistema. Después podés ocultar lo que no uses.',
    hiddenRoutes: [],
  },
];

const BY_ID = new Map(BUSINESS_TYPES.map((t) => [t.id, t]));

export const DEFAULT_BUSINESS_TYPE: BusinessType = 'general';

export function isBusinessType(value: unknown): value is BusinessType {
  return typeof value === 'string' && BY_ID.has(value as BusinessType);
}

/** Tipo de negocio válido: lo que viene de la base, o "general" si falta o es desconocido. */
export const toBusinessType = (value: unknown): BusinessType => (isBusinessType(value) ? value : DEFAULT_BUSINESS_TYPE);

/** Módulos ocultos por defecto del tipo. Devuelve siempre la misma lista para el mismo tipo (sirve como dependencia estable). */
export const defaultHiddenRoutes = (type: BusinessType): readonly RouteId[] => (BY_ID.get(type) ?? BY_ID.get(DEFAULT_BUSINESS_TYPE)!).hiddenRoutes;
