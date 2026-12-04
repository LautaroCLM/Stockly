/** Modalidad de mensualidad de una empresa. */
export type BillingMode = 'exempt' | 'monthly';

/** Estado de acceso de una empresa frente a la plataforma. */
export type AccessState = 'active' | 'suspended' | 'unpaid';

export interface PlatformCompany {
  id: string;
  name: string;
  taxId: string | null;
  isActive: boolean;
  createdAt: string;
  ownerEmail: string | null;
  memberCount: number;
  suspendedAt: string | null;
  suspendReason: string | null;
  billingMode: BillingMode;
  /** Fecha (AAAA-MM-DD) desde la que corre la mensualidad. */
  billingSince: string;
  graceDays: number;
  /** Último período pagado (primer día del mes, AAAA-MM-DD). */
  lastPaidPeriod: string | null;
  lastPaidOn: string | null;
  accessState: AccessState;
  /** Último día con acceso (null si es exenta). */
  accessUntil: string | null;
}

export interface PlatformMember {
  companyId: string;
  userId: string;
  role: 'master_admin' | 'employee';
  isActive: boolean;
  joinedAt: string;
}

export interface PlatformUser {
  id: string;
  email: string;
  fullName: string;
  createdAt: string;
  lastSignInAt: string | null;
  suspendedAt: string | null;
  suspendReason: string | null;
  isPlatformAdmin: boolean;
}

export interface PlatformPayment {
  id: string;
  period: string;
  paidOn: string;
  amount: number | null;
  notes: string | null;
  createdAt: string;
}

/** Empresa del usuario que la plataforma tiene bloqueada. */
export interface BlockedCompany {
  id: string;
  name: string;
  state: Exclude<AccessState, 'active'>;
}

/** Lo que la plataforma dice de quien usa la app. */
export interface MyPlatformAccess {
  isPlatformAdmin: boolean;
  userSuspended: boolean;
  blockedCompanies: BlockedCompany[];
}

export interface PaymentInput {
  companyId: string;
  /** Mes pagado, AAAA-MM. */
  period: string;
  /** Fecha de pago, AAAA-MM-DD. */
  paidOn: string;
  amount: number | null;
  notes: string;
}
