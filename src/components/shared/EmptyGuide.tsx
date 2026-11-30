import React from 'react';
import {
  ArrowLeftRight, ArrowRight, Boxes, CalendarClock, Clock, Droplets, FileBarChart, FileText, History, Landmark, Percent,
  Plus, Receipt, ReceiptText, RotateCcw, ScrollText, ShoppingCart, Tags, Tractor, Truck, UserCheck, Users, Wallet, Warehouse,
  UtensilsCrossed, WifiOff, SearchX, type LucideIcon,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { GUIDES, emptyVariant, type EmptyIconName, type GuideKey } from './emptyGuides';
import { useGoTo } from './GoToContext';

const ICONS: Record<EmptyIconName, LucideIcon> = {
  Boxes, Users, Receipt, Wallet, ShoppingCart, Truck, ReceiptText, ArrowLeftRight, FileText, UserCheck, Tractor, Droplets,
  Percent, Tags, CalendarClock, Warehouse, Landmark, FileBarChart, ScrollText, Clock, History, UtensilsCrossed,
};

interface EmptyGuideProps {
  guide: GuideKey;
  /** La empresa no tiene ningún dato de esto (si es false, es una búsqueda sin resultados). */
  isDatasetEmpty?: boolean;
  /** La carga falló (nunca se invita a crear: los datos no se borraron). */
  error?: string | boolean | null;
  /** Puede crear (si es false, no se ofrece el botón y se dice a quién pedírselo). */
  canCreate?: boolean;
  /** Acción del botón principal (ej. abrir el formulario de alta). */
  onPrimary?: () => void;
  onClearFilters?: () => void;
  onRetry?: () => void;
  /** Más chica, para dentro de ventanas y paneles. */
  compact?: boolean;
  className?: string;
}

/** Pantalla vacía: dice qué es, cuál es el primer paso y lleva a la acción o a la pantalla que falta. */
export const EmptyGuide: React.FC<EmptyGuideProps> = ({
  guide, isDatasetEmpty = true, error = null, canCreate, onPrimary, onClearFilters, onRetry, compact = false, className = '',
}) => {
  const g = GUIDES[guide];
  const { goTo, canGo } = useGoTo();
  const variant = emptyVariant({ hasError: Boolean(error), isDatasetEmpty, canCreate });
  const Icon = variant === 'error' ? WifiOff : variant === 'no-results' ? SearchX : ICONS[g.icon];
  const canNavigate = g.go && canGo(g.go.route);

  return (
    <div role="status" className={`flex flex-col items-center text-center max-w-md mx-auto ${compact ? 'py-4' : 'py-10'} ${className}`}>
      <div className={`${compact ? 'w-10 h-10' : 'w-12 h-12'} rounded-2xl bg-surface-2 border border-border flex items-center justify-center mb-3`}>
        <Icon size={compact ? 18 : 22} className={variant === 'error' ? 'text-danger' : 'text-primary'} />
      </div>

      {variant === 'error' && (
        <>
          <h3 className="text-sm font-semibold text-text-primary">No se pudo cargar</h3>
          <p className="text-xs text-text-muted mt-1">Tus datos no se borraron: hubo un problema para leerlos.{typeof error === 'string' && error ? ` ${error}` : ''}</p>
          {onRetry && <Button size="sm" variant="secondary" className="mt-3 gap-1.5" onClick={onRetry}><RotateCcw size={13} />Reintentar</Button>}
        </>
      )}

      {variant === 'no-results' && (
        <>
          <h3 className="text-sm font-semibold text-text-primary">No encontramos nada</h3>
          <p className="text-xs text-text-muted mt-1">Ningún resultado coincide con la búsqueda o los filtros elegidos.</p>
          {onClearFilters && <Button size="sm" variant="secondary" className="mt-3" onClick={onClearFilters}>Limpiar filtros</Button>}
        </>
      )}

      {(variant === 'no-data' || variant === 'no-permission') && (
        <>
          <h3 className="text-sm font-semibold text-text-primary">{g.title}</h3>
          <p className="text-xs text-text-muted mt-1 leading-relaxed">{g.hint}</p>
          {variant === 'no-permission' && g.noPermission && <p className="text-xs text-text-secondary mt-2">{g.noPermission}</p>}
          {variant === 'no-data' && (
            <div className="mt-3 flex flex-wrap items-center justify-center gap-2">
              {g.primary && onPrimary && (
                <Button size="sm" variant="primary" className="gap-1.5" onClick={onPrimary}><Plus size={14} />{g.primary}</Button>
              )}
              {g.go && canNavigate && (
                <Button size="sm" variant={g.primary && onPrimary ? 'secondary' : 'primary'} className="gap-1.5" onClick={() => goTo(g.go!.route)}>
                  {g.go.label}<ArrowRight size={13} />
                </Button>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
};
