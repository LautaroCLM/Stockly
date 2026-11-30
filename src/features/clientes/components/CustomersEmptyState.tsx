import React from 'react';
import { Card, CardContent } from '@/components/ui/Card';
import { EmptyGuide } from '@/components/shared/EmptyGuide';

interface CustomersEmptyStateProps {
  /** La lista está vacía porque la carga falló. */
  hasLoadError: boolean;
  /** La empresa no tiene clientes (no es un filtro sin resultados). */
  isDirectoryEmpty: boolean;
  canCreate: boolean;
  onCreate: () => void;
  onResetFilters: () => void;
}

/** Directorio vacío, búsqueda sin resultados o carga fallida. */
export const CustomersEmptyState: React.FC<CustomersEmptyStateProps> = ({ hasLoadError, isDirectoryEmpty, canCreate, onCreate, onResetFilters }) => (
  <Card className="border-border/60">
    <CardContent className="p-4">
      <EmptyGuide guide="clientes" isDatasetEmpty={isDirectoryEmpty} error={hasLoadError} canCreate={canCreate}
        onPrimary={onCreate} onClearFilters={onResetFilters} />
    </CardContent>
  </Card>
);
