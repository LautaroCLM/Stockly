import type { Release } from './types';

/**
 * Novedades de cada actualización, de la más nueva a la más vieja.
 * Al publicar una versión con cambios para el usuario, agregar una entrada ARRIBA de todo con un id nuevo
 * (fecha + letra si hay dos el mismo día). Quien actualice la verá en el cartel grande una sola vez.
 * Textos pensados para el usuario: qué puede hacer ahora, no cómo está hecho.
 */
export const RELEASES: readonly Release[] = [
  {
    id: '2026-12-04',
    date: '2026-12-04',
    title: 'Más rápido, más ordenado y con nuevas herramientas',
    items: [
      {
        kind: 'new',
        title: 'Accesos rápidos en el inicio',
        detail: 'Elegí tus pantallas más usadas y abrilas con un clic desde el inicio. Vienen sugeridas según el tipo de negocio.',
      },
      {
        kind: 'new',
        title: 'Importá hasta 10.000 productos',
        detail: 'La importación desde Excel ahora acepta catálogos grandes y los carga por partes, sin trabarse.',
      },
      {
        kind: 'new',
        title: 'Acciones en lote sobre productos',
        detail: 'Desde las opciones avanzadas del inventario podés desactivar, reactivar o eliminar varios productos a la vez.',
      },
      {
        kind: 'new',
        title: 'Respaldo en Excel',
        detail: 'Descargá una copia de los datos de la empresa en un archivo de Excel. Queda registrado quién la bajó.',
      },
      {
        kind: 'new',
        title: 'Comidas y mostrador',
        detail: 'Combos, promos de cocina, ticket de cocina e historial de ventas del mostrador por día.',
      },
      {
        kind: 'new',
        title: 'Buscador general con Ctrl+K',
        detail: 'Encontrá productos, clientes y pantallas desde cualquier lado con Ctrl+K.',
      },
      {
        kind: 'improved',
        title: 'Tipos de negocio',
        detail: 'Al elegir el tipo de negocio, Stockly muestra de entrada los módulos que más te sirven.',
      },
      {
        kind: 'improved',
        title: 'Tu menú, a tu manera',
        detail: 'Ordená los grupos y módulos del menú como prefieras. Stockly también recuerda la última empresa que usaste.',
      },
      {
        kind: 'improved',
        title: 'Carga más rápida',
        detail: 'Las pantallas se cargan cuando las abrís y hay un modo liviano para equipos más lentos.',
      },
    ],
  },
];
