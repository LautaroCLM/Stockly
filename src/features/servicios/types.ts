export type ServiceKind = 'atmosferico' | 'municipio';

export const SERVICE_PAYMENT_METHODS = ['efectivo', 'transferencia', 'debito', 'credito', 'cheque'] as const;
export type ServicePaymentMethod = (typeof SERVICE_PAYMENT_METHODS)[number];

/** Estado de cobro de una orden, calculado a partir del total y lo cobrado. */
export type CollectionStatus = 'pendiente' | 'parcial' | 'cobrado';

export const COLLECTION_STATUS_LABELS: Record<CollectionStatus, string> = {
  pendiente: 'Pendiente',
  parcial: 'Parcial',
  cobrado: 'Cobrado',
};

/** Servicio de Atmosférico u orden del Municipio. */
export interface ServiceOrder {
  id: string;
  kind: ServiceKind;
  number: number;
  date: string;
  clientName: string | null;
  clientPhone: string | null;
  address: string | null;
  description: string | null;
  expedientNumber: string | null;
  purchaseOrder: string | null;
  total: number;
  paidTotal: number;
  dueDate: string | null;
  notes: string | null;
}

export interface ServicePayment {
  id: string;
  orderId: string;
  date: string;
  amount: number;
  method: ServicePaymentMethod;
  inCash: boolean;
  notes: string | null;
}

/** Valores del formulario de alta o edición, tal como los escribe el usuario. */
export interface ServiceOrderInput {
  orderId: string | null;
  kind: ServiceKind;
  date: string;
  clientName: string;
  clientPhone: string;
  address: string;
  description: string;
  expedientNumber: string;
  purchaseOrder: string;
  total: string;
  dueDate: string;
  notes: string;
}

export interface ServicePaymentInput {
  date: string;
  amount: string;
  method: ServicePaymentMethod;
  notes: string;
}

export type ServiceActionResult =
  | { ok: true; cashRegistered?: boolean }
  | { ok: false; message: string; uncertain?: boolean };
