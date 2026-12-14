import { Droplets, Landmark } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import type { ServiceKind } from './types';

export interface KindConfig {
  title: string;
  subtitle: string;
  icon: LucideIcon;
  newLabel: string;
  /** "servicio" u "orden", para los textos. */
  item: string;
  itemPlural: string;
  searchPlaceholder: string;
  ordersTabLabel: string;
}

export const KIND_CONFIG: Record<ServiceKind, KindConfig> = {
  atmosferico: {
    title: 'Atmosférico',
    subtitle: 'Gestión de servicios realizados y seguimiento de cobros.',
    icon: Droplets,
    newLabel: 'Nuevo servicio',
    item: 'servicio',
    itemPlural: 'servicios',
    searchPlaceholder: 'Buscar por cliente, dirección, descripción u observaciones...',
    ordersTabLabel: 'Servicios',
  },
  municipio: {
    title: 'Cuenta Corriente Municipio',
    subtitle: 'Gestión de entregas, cuentas por cobrar y seguimiento de pagos del municipio.',
    icon: Landmark,
    newLabel: 'Nueva orden',
    item: 'orden',
    itemPlural: 'órdenes',
    searchPlaceholder: 'Buscar por expediente, orden de compra u observaciones...',
    ordersTabLabel: 'Órdenes',
  },
};
