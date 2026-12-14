import React from 'react';
import { AlertTriangle, Inbox, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';

/** Etiqueta + campo, con asterisco si es obligatorio. */
export const FormField: React.FC<{ id: string; label: string; required?: boolean; className?: string; children: React.ReactNode }> = ({
  id, label, required, className, children,
}) => (
  <div className={`space-y-1 ${className ?? ''}`}>
    <label htmlFor={id} className="font-semibold text-text-secondary">{label} {required && <span className="text-danger">*</span>}</label>
    {children}
  </div>
);

/** Tarjeta con título para los formularios de carga dentro de las pestañas. */
export const FormCard: React.FC<{ title: string; icon: React.ReactNode; children: React.ReactNode }> = ({ title, icon, children }) => (
  <section className="rounded-xl border border-border bg-surface p-5 space-y-4">
    <h2 className="flex items-center gap-2 text-sm font-bold text-text-primary">
      <span className="text-primary">{icon}</span>{title}
    </h2>
    {children}
  </section>
);

interface ListStateProps {
  isLoading: boolean;
  error: string | null;
  isEmpty: boolean;
  emptyText: string;
  loadingText: string;
  onRetry: () => void;
  children: React.ReactNode;
}

/** Estados de una lista: error (con reintentar), cargando, vacía o el contenido. */
export const ListState: React.FC<ListStateProps> = ({ isLoading, error, isEmpty, emptyText, loadingText, onRetry, children }) => (
  <>
    {error && (
      <div role="alert" className="p-3 rounded-xl bg-danger/10 border border-danger/30 text-danger text-xs flex items-center gap-2">
        <AlertTriangle size={14} />
        <span className="flex-1">{error}</span>
        <Button variant="secondary" size="sm" onClick={onRetry}>Reintentar</Button>
      </div>
    )}
    {isEmpty && isLoading ? (
      <p className="py-10 text-center text-xs text-text-muted">
        <Loader2 size={16} className="inline animate-spin mr-2 text-primary" />{loadingText}
      </p>
    ) : isEmpty ? (
      !error && (
        <div className="py-10 flex flex-col items-center gap-2 text-xs text-text-muted">
          <Inbox size={28} className="text-text-muted/60" />
          <span>{emptyText}</span>
        </div>
      )
    ) : (
      children
    )}
  </>
);

export const TH = 'p-3 font-semibold whitespace-nowrap';
export const TD = 'p-3 whitespace-nowrap';
