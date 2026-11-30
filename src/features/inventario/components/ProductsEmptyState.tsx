import React from 'react';
import { EmptyGuide } from '@/components/shared/EmptyGuide';

interface ProductsEmptyStateProps {
  /** true si la empresa todavía no tiene ningún producto cargado. */
  isCatalogEmpty: boolean;
  /** Error de carga: si la lista está vacía por un error, no se invita a crear productos. */
  loadError?: string | null;
  onClearFilters: () => void;
  onCreateProduct: () => void;
}

/**
 * Estado vacío de la tabla de inventario.
 * Distingue un catálogo sin productos, una búsqueda sin resultados y una carga fallida.
 */
export const ProductsEmptyState: React.FC<ProductsEmptyStateProps> = ({ isCatalogEmpty, loadError = null, onClearFilters, onCreateProduct }) => (
  <EmptyGuide guide="inventario" isDatasetEmpty={isCatalogEmpty} error={isCatalogEmpty ? loadError : null}
    onPrimary={onCreateProduct} onClearFilters={onClearFilters} compact />
);
