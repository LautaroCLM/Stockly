import React from 'react';
import type { RouteId, Company, NavSection } from '@/types';
import type { Product, Sale } from '@/features/inventario/types';
import type { useProducts } from '@/features/inventario/hooks/useProducts';
import type { useCategories } from '@/features/inventario/hooks/useCategories';
import type { useSuppliers } from '@/features/proveedores/hooks/useSuppliers';
import type { useCustomers } from '@/features/clientes/hooks/useCustomers';
import type { useCompanyMembers } from '@/features/companies/hooks/useCompanyMembers';
import type { useCompanySettings } from '@/features/companies/hooks/useCompanySettings';
import { DashboardPage } from '@/features/dashboard/DashboardPage';
import { InventarioScreen } from '@/features/inventario/InventarioScreen';
import type { StockLotsState } from '@/features/vencimientos/hooks/useStockLots';
import type { WarehousesState } from '@/features/depositos/hooks/useWarehouses';
import { VentasPage } from '@/features/ventas/VentasPage';
import { DocumentosPage } from '@/features/documentos/DocumentosPage';
import { PreciosScreen } from '@/features/precios/PreciosScreen';
import { ComidasPage } from '@/features/comidas/ComidasPage';
import { HistorialStockPage } from '@/features/historial/HistorialStockPage';
import { AuditLogPage } from '@/features/auditoria/AuditLogPage';
import { CajaPage } from '@/features/caja/CajaPage';
import { FinanzasPage } from '@/features/finanzas/FinanzasPage';
import { GastosPage } from '@/features/gastos/GastosPage';
import { CobrosPagosPage } from '@/features/cobros/CobrosPagosPage';
import { InformesPage } from '@/features/informes/InformesPage';
import { MaquinasPage } from '@/features/maquinas/MaquinasPage';
import { EmpleadosPage } from '@/features/empleados/EmpleadosPage';
import { FichajePage } from '@/features/empleados/FichajePage';
import { PermisosPage } from '@/features/permisos/PermisosPage';
import { PreferenciasPage } from '@/features/preferencias/PreferenciasPage';
import type { HiddenRoutesState } from '@/features/preferencias/hooks/useHiddenRoutes';
import type { MenuOrderState } from '@/features/preferencias/hooks/useMenuOrder';
import { atLeast, effectiveLevel } from '@/features/permisos/access';
import type { ModuleKey, ModuleLevels } from '@/features/permisos/types';
import { ProveedoresPage } from '@/features/proveedores/components/ProveedoresPage';
import { ClientesPage } from '@/features/clientes/components/ClientesPage';
import { ComprasPage } from '@/features/compras/components/ComprasPage';
import { MembersPage } from '@/features/companies/components/MembersPage';
import { CompanySettingsPage } from '@/features/companies/components/CompanySettingsPage';
import { EmptyState } from '@/components/shared/EmptyState';

interface WorkspaceRoutesProps {
  route: RouteId;
  onNavigate: (route: RouteId) => void;
  company: Company;
  currentUserId: string;
  isMasterAdmin: boolean;
  /** Permisos del rol empleado (null mientras cargan). */
  permissionLevels: ModuleLevels | null;
  inventorySearch: { query: string; id: number } | null;
  /** Búsquedas pedidas desde la paleta Ctrl+K. */
  customerSearch: { query: string; id: number } | null;
  salesSearch: { query: string; id: number } | null;
  /** Pedido de reposición desde el Dashboard (cambia en cada pedido). */
  restockRequest: number;
  onRequestRestock: () => void;
  catalog: ReturnType<typeof useProducts>;
  categories: ReturnType<typeof useCategories>;
  suppliers: ReturnType<typeof useSuppliers>;
  customers: ReturnType<typeof useCustomers>;
  members: ReturnType<typeof useCompanyMembers>;
  settings: ReturnType<typeof useCompanySettings>;
  lots: StockLotsState;
  warehouses: WarehousesState;
  cart: {
    totalItemsCount: number;
    total: number;
    getQuantity: (productId: string) => number;
    addProduct: (product: Product) => void;
    removeOne: (product: Product) => void;
    open: () => void;
  };
  onViewReceipt: (sale: Sale) => void;
  /** Módulos permitidos (para elegir cuáles ocultar) y preferencias de la persona. */
  permittedSections: NavSection[];
  preferences: HiddenRoutesState;
  menuOrder: MenuOrderState;
}

const reloadCatalog = (catalog: WorkspaceRoutesProps['catalog'], context: string) => () => {
  catalog.reloadProducts().catch((err) => console.warn(`Error al recargar productos ${context}:`, err));
};

/** Pantalla de la ruta activa. Solo ensambla las páginas de cada módulo. */
export const WorkspaceRoutes: React.FC<WorkspaceRoutesProps> = (props) => {
  const { route, onNavigate, company, isMasterAdmin, catalog, categories, suppliers, customers, members, settings, cart } =
    props;
  const goTo = (target: RouteId) => () => onNavigate(target);
  // Proveedores activos para elegir el habitual de cada producto
  const activeSuppliers = suppliers.suppliers.filter((s) => s.isActive).map((s) => ({ id: s.id, name: s.name }));
  // Acceso a un módulo configurable: ver (cargar la pantalla) y operar (modificar)
  const access = (module: ModuleKey) => {
    const level = effectiveLevel(isMasterAdmin, props.permissionLevels, module);
    return { canView: atLeast(level, 'view'), canOperate: atLeast(level, 'operate') };
  };

  switch (route) {
    case 'dashboard':
      return (
        <DashboardPage company={company} products={catalog.products} isMasterAdmin={isMasterAdmin}
          onNavigateToInventario={goTo('inventario')} onNavigateToHistorial={goTo('historial')} onNavigate={onNavigate}
          onRestock={access('compras').canView ? props.onRequestRestock : undefined} />
      );
    case 'inventario':
      return (
        <InventarioScreen
          expiry={access('productos').canView ? { lotsState: props.lots, isMasterAdmin, onStockChanged: reloadCatalog(catalog, 'tras baja de lote') } : undefined}
          depositos={isMasterAdmin || (props.warehouses.isMulti && access('productos').canView) ? { warehouses: props.warehouses, isMasterAdmin,
            canTransfer: access('productos').canOperate, onStockChanged: reloadCatalog(catalog, 'tras transferencia') } : undefined}
          company={company}
          searchRequest={props.inventorySearch}
          products={catalog.products}
          categories={categories.categories}
          suppliers={activeSuppliers}
          isProductsLoading={catalog.isLoading}
          productsError={catalog.error}
          productsSyncWarning={catalog.syncWarning}
          onReloadProducts={catalog.reloadProducts}
          isCategoriesLoading={categories.isLoading}
          categoriesError={categories.error}
          isMasterAdmin={access('productos').canOperate}
          cartItemsCount={cart.totalItemsCount}
          cartTotal={cart.total}
          getItemQuantityInCart={cart.getQuantity}
          onAddToCart={cart.addProduct}
          onRemoveOneFromCart={cart.removeOne}
          onOpenCart={cart.open}
          onCreateProduct={catalog.createProduct}
          onUpdateProduct={catalog.updateProduct}
          onDeactivateProduct={catalog.deactivateProduct}
          onReactivateProduct={catalog.reactivateProduct}
          onAdjustStock={catalog.adjustStock}
          onImportInitialStock={catalog.importInitialStock}
          onCreateCategory={categories.createCategory}
          onRenameCategory={categories.renameCategory}
          onDeleteCategory={categories.deleteCategory}
        />
      );
    case 'ventas':
      return (
        <VentasPage company={company} customers={customers.customers} isMasterAdmin={access('anular_ventas').canOperate}
          onViewReceipt={props.onViewReceipt} onNavigateToInventario={goTo('inventario')}
          onSaleCancelled={reloadCatalog(catalog, 'tras anulación')} canInvoice={access('facturacion').canOperate}
          canEditSeller={access('personal').canOperate} searchRequest={props.salesSearch} />
      );
    case 'documentos':
      return <DocumentosPage company={company} {...access('documentos')} isMasterAdmin={isMasterAdmin} products={catalog.products} customers={customers.customers} />;
    case 'precios':
      return <PreciosScreen company={company} {...access('precios')} categories={categories.categories} suppliers={suppliers.suppliers} products={catalog.products} onPricesChanged={reloadCatalog(catalog, 'tras cambio de precios')} />;
    case 'historial':
      return <HistorialStockPage company={company} products={catalog.products} onNavigateToInventario={goTo('inventario')} showWarehouse={props.warehouses.warehouses.length > 1} />;
    case 'caja':
      return <CajaPage company={company} canOperate={access('caja').canOperate} />;
    case 'finanzas':
      return <FinanzasPage company={company} canView={access('finanzas').canView} />;
    case 'gastos':
      return <GastosPage company={company} {...access('gastos')} suppliers={suppliers.suppliers} />;
    case 'cobros-pagos':
      return <CobrosPagosPage company={company} {...access('cobros_pagos')} customers={customers.customers} />;
    case 'municipio':
      return <CobrosPagosPage company={company} {...access('cobros_pagos')} customers={customers.customers} onlyMunicipalities onViewReceipt={props.onViewReceipt} />;
    case 'comidas':
      return <ComidasPage company={company} {...access('comidas')} customers={customers.customers} onStockChanged={reloadCatalog(catalog, 'tras una venta de comidas')} />;
    case 'informes':
      return <InformesPage company={company} canView={access('informes').canView} />;
    case 'maquinas':
      return <MaquinasPage company={company} {...access('maquinas')} />;
    case 'atmosferico':
      return <MaquinasPage company={company} {...access('maquinas')} onlyType="atmosferico" />;
    case 'personal':
      return <EmpleadosPage company={company} {...access('personal')} />;
    case 'fichaje':
      return <FichajePage company={company} />;
    case 'mis-preferencias':
      return <PreferenciasPage sections={props.permittedSections} preferences={props.preferences} menuOrder={props.menuOrder} />;
    case 'config-permisos':
      return <PermisosPage company={company} isMasterAdmin={isMasterAdmin} />;
    case 'auditoria':
      return <AuditLogPage company={company} isMasterAdmin={isMasterAdmin} />;
    case 'proveedores':
      return (
        <ProveedoresPage company={company} suppliers={suppliers.suppliers} isLoading={suppliers.isLoading}
          error={suppliers.error} isMasterAdmin={access('proveedores').canOperate} onReload={suppliers.reloadSuppliers}
          onSaveSupplier={suppliers.saveSupplier} onToggleStatus={suppliers.toggleStatus} />
      );
    case 'compras':
      return (
        <ComprasPage company={company} suppliers={suppliers.suppliers} products={catalog.products}
          {...access('compras')} onStockChanged={reloadCatalog(catalog, 'tras compra')}
          onNavigateHome={goTo('dashboard')} restockRequest={props.restockRequest} />
      );
    case 'clientes':
      return (
        <ClientesPage company={company} customers={customers.customers} isLoading={customers.isLoading}
          error={customers.error} isMasterAdmin={access('clientes').canOperate} onReload={customers.reloadCustomers}
          onSaveCustomer={customers.saveCustomer} onToggleStatus={customers.toggleStatus} searchRequest={props.customerSearch} />
      );
    case 'config-miembros':
      return (
        <MembersPage company={company} members={members.members} invitations={members.invitations}
          isLoading={members.isLoading} error={members.error} currentUserId={props.currentUserId}
          isMasterAdmin={isMasterAdmin} isOwner={Boolean(company.isOwner)} onReload={members.reload}
          onInviteUser={members.inviteUser} onRevokeInvitation={members.revokeInvitation}
          onDeactivateMember={members.deactivateMember} onReactivateMember={members.reactivateMember} />
      );
    case 'config-empresa':
      return (
        <CompanySettingsPage company={company} settings={settings.settings} isLoading={settings.isLoading}
          error={settings.error} isMasterAdmin={isMasterAdmin} onReload={settings.reload}
          onUpdateNegativeStockPolicy={settings.updateNegativeStockPolicy} />
      );
    default:
      return <EmptyState routeId={route} onNavigateHome={goTo('dashboard')} />;
  }
};
