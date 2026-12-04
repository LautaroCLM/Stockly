import React, { useMemo, useState } from 'react';
import { AlertCircle, Building2, RefreshCw, Search, ShieldCheck, Users } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { PageLoading } from '@/components/shared/PageLoading';
import { localDateInputValue } from '@/lib/localDate';
import { usePlatformData } from './hooks/usePlatformData';
import { deletePayment, recordPayment, setCompanyBilling, setCompanySuspended, setUserSuspended } from './api/platformApi';
import { CompaniesTable } from './components/CompaniesTable';
import { UsersTable } from './components/UsersTable';
import { SuspendDialog, type SuspendTarget } from './components/SuspendDialog';
import { BillingDialog } from './components/BillingDialog';
import { PaymentsDialog } from './components/PaymentsDialog';
import type { PlatformCompany } from './types';

type Tab = 'companies' | 'users';

const matches = (query: string, ...values: (string | null)[]) =>
  !query || values.some((value) => value?.toLowerCase().includes(query));

/** Panel de administración de la plataforma (solo super-admin; la base lo verifica en cada operación). */
export const PlataformaPage: React.FC<{ onExit?: () => void }> = ({ onExit }) => {
  const data = usePlatformData();
  const [tab, setTab] = useState<Tab>('companies');
  const [query, setQuery] = useState('');
  const [suspendTarget, setSuspendTarget] = useState<SuspendTarget | null>(null);
  const [billingFor, setBillingFor] = useState<PlatformCompany | null>(null);
  const [paymentsFor, setPaymentsFor] = useState<PlatformCompany | null>(null);
  const today = localDateInputValue();
  const q = query.trim().toLowerCase();

  const usersById = useMemo(() => new Map(data.users.map((user) => [user.id, user])), [data.users]);
  const companiesById = useMemo(() => new Map(data.companies.map((company) => [company.id, company])), [data.companies]);
  const companies = data.companies.filter((company) => matches(q, company.name, company.ownerEmail, company.taxId));
  const users = data.users.filter((user) => matches(q, user.fullName, user.email));
  const blockedCount = data.companies.filter((company) => company.accessState !== 'active').length;

  const confirmSuspend = (target: SuspendTarget, reason: string) =>
    data.run(() =>
      target.kind === 'company'
        ? setCompanySuspended(target.id, target.suspend, reason)
        : setUserSuspended(target.id, target.suspend, reason)
    );

  const tabButton = (value: Tab, label: string, icon: React.ReactNode, count: number) => (
    <button type="button" onClick={() => setTab(value)} aria-pressed={tab === value}
      className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors ${tab === value ? 'bg-primary text-white' : 'text-text-secondary hover:bg-surface-2'}`}>
      {icon} {label} <span className="opacity-70">({count})</span>
    </button>
  );

  return (
    <div className="space-y-5 p-4 sm:p-6 max-w-5xl mx-auto">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-accent/15 text-accent flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-lg font-bold text-text-primary">Plataforma</h1>
            <p className="text-xs text-text-muted">
              Empresas, usuarios y mensualidades{blockedCount > 0 && ` · ${blockedCount} empresa${blockedCount === 1 ? '' : 's'} bloqueada${blockedCount === 1 ? '' : 's'}`}
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          {onExit && <Button variant="outline" onClick={onExit}>Volver</Button>}
          <Button variant="outline" onClick={() => void data.reload()} disabled={data.isLoading}>
            <RefreshCw className={`w-4 h-4 ${data.isLoading ? 'animate-spin' : ''}`} /> Actualizar
          </Button>
        </div>
      </header>

      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 p-1 rounded-xl bg-surface border border-border">
          {tabButton('companies', 'Empresas', <Building2 className="w-4 h-4" />, data.companies.length)}
          {tabButton('users', 'Usuarios', <Users className="w-4 h-4" />, data.users.length)}
        </div>
        <label className="relative flex-1 min-w-[200px]">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Buscar por nombre, email o CUIT"
            aria-label="Buscar" className="w-full pl-9 pr-3 py-2 text-xs rounded-lg bg-surface-2 border border-border text-text-primary" />
        </label>
      </div>

      {data.error ? (
        <div role="alert" className="flex items-center gap-3 p-4 rounded-xl border border-danger/30 bg-danger/10 text-xs text-danger">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span className="flex-1">{data.error}</span>
          <Button variant="outline" size="sm" onClick={() => void data.reload()}>Reintentar</Button>
        </div>
      ) : data.isLoading && data.companies.length === 0 ? (
        <PageLoading />
      ) : tab === 'companies' ? (
        companies.length === 0 ? (
          <p className="text-center text-xs text-text-muted py-12">{q ? 'Ninguna empresa coincide con la búsqueda.' : 'Todavía no hay empresas.'}</p>
        ) : (
          <CompaniesTable companies={companies} members={data.members} usersById={usersById} today={today}
            onSuspend={(company) => setSuspendTarget({ kind: 'company', id: company.id, name: company.name, suspend: !company.suspendedAt })}
            onBilling={setBillingFor} onPayments={setPaymentsFor} />
        )
      ) : users.length === 0 ? (
        <p className="text-center text-xs text-text-muted py-12">{q ? 'Ningún usuario coincide con la búsqueda.' : 'Todavía no hay usuarios.'}</p>
      ) : (
        <UsersTable users={users} members={data.members} companiesById={companiesById}
          onSuspend={(user) => setSuspendTarget({ kind: 'user', id: user.id, name: `${user.fullName} (${user.email})`, suspend: !user.suspendedAt })} />
      )}

      {suspendTarget && <SuspendDialog target={suspendTarget} onClose={() => setSuspendTarget(null)} onConfirm={confirmSuspend} />}
      {billingFor && (
        <BillingDialog company={billingFor} onClose={() => setBillingFor(null)}
          onConfirm={(mode, graceDays) => data.run(() => setCompanyBilling(billingFor.id, mode, graceDays))} />
      )}
      {paymentsFor && (
        <PaymentsDialog company={paymentsFor} today={today} onClose={() => setPaymentsFor(null)}
          onRecord={(input) => data.run(() => recordPayment(input))}
          onDelete={(paymentId) => data.run(() => deletePayment(paymentId))} />
      )}
    </div>
  );
};
