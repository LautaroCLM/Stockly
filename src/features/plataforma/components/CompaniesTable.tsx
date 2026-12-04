import React, { useState } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatDateShort } from '@/lib/formatters';
import { ACCESS_STATE_LABEL, daysLeft } from '../access';
import type { PlatformCompany, PlatformMember, PlatformUser } from '../types';

interface CompaniesTableProps {
  companies: PlatformCompany[];
  members: PlatformMember[];
  usersById: Map<string, PlatformUser>;
  today: string;
  onSuspend: (company: PlatformCompany) => void;
  onBilling: (company: PlatformCompany) => void;
  onPayments: (company: PlatformCompany) => void;
}

const STATE_VARIANT = { active: 'success', suspended: 'danger', unpaid: 'warning' } as const;

function billingText(company: PlatformCompany, today: string): string {
  if (company.billingMode === 'exempt') return 'Exenta';
  const left = daysLeft(company.accessUntil, today);
  const until = company.accessUntil ? formatDateShort(company.accessUntil) : '—';
  if (left === null) return 'Mensual';
  return left >= 0 ? `Mensual · al día hasta ${until}` : `Mensual · vencida desde ${until}`;
}

/** Todas las empresas, con su estado, mensualidad y miembros (desplegables). */
export const CompaniesTable: React.FC<CompaniesTableProps> = ({
  companies, members, usersById, today, onSuspend, onBilling, onPayments,
}) => {
  const [open, setOpen] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setOpen((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  return (
    <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-surface">
      {companies.map((company) => {
        const isOpen = open.has(company.id);
        const companyMembers = members.filter((member) => member.companyId === company.id);
        return (
          <div key={company.id}>
            <div className="flex flex-wrap items-center gap-3 p-3 sm:p-4">
              <button type="button" onClick={() => toggle(company.id)} aria-expanded={isOpen}
                className="flex items-center gap-2 min-w-0 flex-1 text-left">
                {isOpen ? <ChevronDown className="w-4 h-4 text-text-muted shrink-0" /> : <ChevronRight className="w-4 h-4 text-text-muted shrink-0" />}
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-text-primary truncate">{company.name}</span>
                  <span className="block text-[11px] text-text-muted truncate">
                    {company.ownerEmail ?? 'Sin titular'} · {company.memberCount} miembro{company.memberCount === 1 ? '' : 's'}
                    {!company.isActive && ' · desactivada por su titular'}
                  </span>
                </span>
              </button>
              <div className="flex flex-col items-end gap-1">
                <Badge variant={STATE_VARIANT[company.accessState]}>{ACCESS_STATE_LABEL[company.accessState]}</Badge>
                <span className="text-[11px] text-text-muted">{billingText(company, today)}</span>
              </div>
              <div className="flex gap-1.5">
                <Button variant="outline" size="sm" onClick={() => onPayments(company)}>Pagos</Button>
                <Button variant="outline" size="sm" onClick={() => onBilling(company)}>Mensualidad</Button>
                <Button variant={company.suspendedAt ? 'primary' : 'danger'} size="sm" onClick={() => onSuspend(company)}>
                  {company.suspendedAt ? 'Reactivar' : 'Suspender'}
                </Button>
              </div>
            </div>
            {isOpen && (
              <div className="px-4 pb-4 sm:pl-10 space-y-1.5">
                {company.suspendReason && (
                  <p className="text-[11px] text-danger">Motivo de la suspensión: {company.suspendReason}</p>
                )}
                {companyMembers.length === 0 ? (
                  <p className="text-xs text-text-muted">Sin miembros.</p>
                ) : (
                  companyMembers.map((member) => {
                    const user = usersById.get(member.userId);
                    return (
                      <div key={member.userId} className="flex items-center gap-2 text-xs bg-surface-2/50 border border-border rounded-lg px-3 py-1.5">
                        <span className="flex-1 min-w-0 truncate text-text-primary">
                          {user?.fullName ?? 'Usuario'} <span className="text-text-muted">· {user?.email ?? member.userId}</span>
                        </span>
                        <Badge variant={member.role === 'master_admin' ? 'primary' : 'neutral'}>
                          {member.role === 'master_admin' ? 'Master Admin' : 'Empleado'}
                        </Badge>
                        {!member.isActive && <Badge variant="neutral">Baja en la empresa</Badge>}
                        {user?.suspendedAt && <Badge variant="danger">Suspendido</Badge>}
                      </div>
                    );
                  })
                )}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
