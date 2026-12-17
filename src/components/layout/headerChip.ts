/**
 * Forma de los controles del encabezado: no hay barra de fondo, cada botón flota solo.
 * `CHIP` es la superficie (en modo ultra pasa a vidrio con .glass-chip, ver styles/ultraGlass.css),
 * `PILL` la pastilla con texto y `CIRCLE` el botón redondo de un solo ícono.
 */
export const CHIP =
  'glass-chip border border-border/70 bg-surface/85 backdrop-blur-md shadow-sm shadow-black/10 transition-colors';
export const CHIP_HOVER = 'hover:bg-surface-2 hover:border-border-active';
export const PILL = `${CHIP} ${CHIP_HOVER} h-10 rounded-full`;
export const CIRCLE = `${CHIP} ${CHIP_HOVER} h-10 w-10 rounded-full flex items-center justify-center shrink-0 text-text-secondary hover:text-text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/50`;
