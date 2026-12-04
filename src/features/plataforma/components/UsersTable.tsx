import React from 'react';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { formatDateTime } from '@/lib/formatters';
import type { PlatformCompany, PlatformMember, PlatformUser } from '../types';

interface UsersTableProps {
  users: PlatformUser[];
  members: PlatformMember[];
  companiesById: Map<string, PlatformCompany>;
  onSuspend: (user: PlatformUser) => void;
}

/** Todos los usuarios, con sus empresas y roles. */
export const UsersTable: React.FC<UsersTableProps> = ({ users, members, companiesById, onSuspend }) => (
  <div className="divide-y divide-border border border-border rounded-xl overflow-hidden bg-surface">
    {users.map((user) => {
      const memberships = members.filter((member) => member.userId === user.id);
      return (
        <div key={user.id} className="flex flex-wrap items-start gap-3 p-3 sm:p-4">
          <div className="min-w-0 flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="text-sm font-semibold text-text-primary truncate">{user.fullName}</span>
              {user.isPlatformAdmin && <Badge variant="accent">Super-admin</Badge>}
              {user.suspendedAt && <Badge variant="danger">Suspendido</Badge>}
            </div>
            <p className="text-[11px] text-text-muted truncate">
              {user.email} · último ingreso: {user.lastSignInAt ? formatDateTime(user.lastSignInAt) : 'nunca'}
            </p>
            {user.suspendReason && <p className="text-[11px] text-danger">Motivo: {user.suspendReason}</p>}
            <div className="flex flex-wrap gap-1">
              {memberships.length === 0 ? (
                <span className="text-[11px] text-text-muted">Sin empresas</span>
              ) : (
                memberships.map((member) => (
                  <Badge key={member.companyId} variant={member.isActive ? 'neutral' : 'warning'}>
                    {companiesById.get(member.companyId)?.name ?? 'Empresa'} ·{' '}
                    {member.role === 'master_admin' ? 'Master Admin' : 'Empleado'}
                    {!member.isActive && ' (baja)'}
                  </Badge>
                ))
              )}
            </div>
          </div>
          {!user.isPlatformAdmin && (
            <Button variant={user.suspendedAt ? 'primary' : 'danger'} size="sm" onClick={() => onSuspend(user)}>
              {user.suspendedAt ? 'Reactivar' : 'Suspender'}
            </Button>
          )}
        </div>
      );
    })}
  </div>
);
