import React from 'react';
import { Ban, CreditCard, LogOut, RefreshCw, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { BlockedCompany } from '../types';

const Frame: React.FC<{ tone: 'danger' | 'warning'; icon: React.ReactNode; title: string; children: React.ReactNode }> = ({
  tone,
  icon,
  title,
  children,
}) => (
  // Pantalla completa sin botón de cierre: no se puede descartar.
  <div
    role="alertdialog"
    aria-modal="true"
    aria-labelledby="platform-block-title"
    className="fixed inset-0 z-[100] bg-bg/95 backdrop-blur-sm flex items-center justify-center p-4"
  >
    <div className={`w-full max-w-md bg-surface border rounded-2xl p-6 shadow-2xl space-y-4 text-center ${tone === 'danger' ? 'border-danger/40' : 'border-warning/40'}`}>
      <div className={`w-14 h-14 rounded-full flex items-center justify-center mx-auto ${tone === 'danger' ? 'bg-danger/10 text-danger' : 'bg-warning/10 text-warning'}`}>
        {icon}
      </div>
      <h2 id="platform-block-title" className="text-lg font-bold text-text-primary">{title}</h2>
      {children}
    </div>
  </div>
);

/** Cartel fijo para una cuenta suspendida por la plataforma. Solo permite cerrar sesión. */
export const AccountSuspendedScreen: React.FC<{ onSignOut: () => void }> = ({ onSignOut }) => (
  <Frame tone="danger" icon={<ShieldAlert className="w-7 h-7" />} title="Tu cuenta está temporalmente suspendida">
    <p className="text-sm text-text-secondary leading-relaxed">
      Mientras dure la suspensión no vas a poder usar Stockly. Para más información, comunicate con la administración.
    </p>
    <Button variant="danger" className="w-full text-xs" onClick={onSignOut}>
      <LogOut className="w-4 h-4 mr-1.5" /> Cerrar sesión
    </Button>
  </Frame>
);

interface CompanyBlockedScreenProps {
  companies: BlockedCompany[];
  isPlatformAdmin: boolean;
  onOpenPlatform: () => void;
  onRetry: () => void;
  onSignOut: () => void;
}

/** Todas las empresas del usuario están bloqueadas (suspendidas o con la mensualidad vencida). */
export const CompanyBlockedScreen: React.FC<CompanyBlockedScreenProps> = ({
  companies, isPlatformAdmin, onOpenPlatform, onRetry, onSignOut,
}) => {
  const allUnpaid = companies.every((company) => company.state === 'unpaid');
  return (
    <Frame
      tone={allUnpaid ? 'warning' : 'danger'}
      icon={allUnpaid ? <CreditCard className="w-7 h-7" /> : <Ban className="w-7 h-7" />}
      title={allUnpaid ? 'Mensualidad vencida' : 'Empresa temporalmente suspendida'}
    >
      <ul className="text-left space-y-1.5">
        {companies.map((company) => (
          <li key={company.id} className="flex items-center justify-between gap-2 text-xs bg-surface-2/60 border border-border rounded-lg px-3 py-2">
            <span className="font-semibold text-text-primary truncate">{company.name}</span>
            <span className={company.state === 'unpaid' ? 'text-warning' : 'text-danger'}>
              {company.state === 'unpaid' ? 'Mensualidad vencida' : 'Suspendida'}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-text-secondary leading-relaxed">
        {allUnpaid
          ? 'El acceso está bloqueado hasta regularizar el pago. Comunicate con la administración.'
          : 'El acceso a la empresa está bloqueado. Comunicate con la administración.'}
      </p>
      {isPlatformAdmin && (
        <Button className="w-full text-xs" onClick={onOpenPlatform}>
          <ShieldCheck className="w-4 h-4 mr-1.5" /> Abrir panel de plataforma
        </Button>
      )}
      <div className="flex gap-2">
        <Button variant="outline" className="flex-1 text-xs" onClick={onRetry}>
          <RefreshCw className="w-4 h-4 mr-1.5" /> Reintentar
        </Button>
        <Button variant="danger" className="flex-1 text-xs" onClick={onSignOut}>
          <LogOut className="w-4 h-4 mr-1.5" /> Cerrar sesión
        </Button>
      </div>
    </Frame>
  );
};
