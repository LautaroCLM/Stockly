import type { Variants } from 'motion/react';
import { DURATION, EASE_OUT, OFFSET } from './tokens';

/** Fondo oscuro de una ventana: solo opacidad. */
export const overlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: DURATION.base, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: DURATION.fast, ease: EASE_OUT } },
};

/** Panel de una ventana: baja unos píxeles mientras aparece; al salir se desvanece. */
export const modalPanelVariants: Variants = {
  hidden: { opacity: 0, y: OFFSET.y, scale: 0.985 },
  visible: { opacity: 1, y: 0, scale: 1, transition: { duration: DURATION.base, ease: EASE_OUT } },
  exit: { opacity: 0, y: OFFSET.y / 2, scale: 0.99, transition: { duration: DURATION.fast, ease: EASE_OUT } },
};

/**
 * Panel de una ventana en modo ultra: entra con un resorte apenas perceptible (sube, se agranda y se
 * enfoca) y sale rápido. La salida es más corta que la entrada: cerrar tiene que sentirse inmediato.
 */
export const ultraModalPanelVariants: Variants = {
  hidden: { opacity: 0, y: 14, scale: 0.96, filter: 'blur(4px)' },
  visible: {
    opacity: 1, y: 0, scale: 1, filter: 'blur(0px)',
    transition: { type: 'spring', duration: 0.42, bounce: 0.18, opacity: { duration: 0.18 }, filter: { duration: 0.22 } },
  },
  exit: { opacity: 0, y: 6, scale: 0.97, filter: 'blur(2px)', transition: { duration: 0.14, ease: EASE_OUT } },
};

/** Menú desplegable o popover. */
export const popoverVariants: Variants = {
  hidden: { opacity: 0, y: OFFSET.y / 2 },
  visible: { opacity: 1, y: 0, transition: { duration: DURATION.fast, ease: EASE_OUT } },
  exit: { opacity: 0, y: OFFSET.y / 2, transition: { duration: DURATION.fast, ease: EASE_OUT } },
};

/** Bloque de contenido que aparece (por ejemplo, un aviso o un panel que se abre). */
export const fadeDownVariants: Variants = {
  hidden: { opacity: 0, y: OFFSET.y },
  visible: { opacity: 1, y: 0, transition: { duration: DURATION.page, ease: EASE_OUT } },
  exit: { opacity: 0, transition: { duration: DURATION.fast, ease: EASE_OUT } },
};

/** Contenedor que escalona la aparición de sus hijos (motion) de arriba hacia abajo. */
export const staggerContainerVariants = (stagger = 0.04, delayChildren = 0): Variants => ({
  hidden: {},
  visible: { transition: { staggerChildren: stagger, delayChildren } },
});

/** Panel lateral que entra desde la derecha y sale hacia el mismo lado. */
export const drawerRightVariants: Variants = {
  hidden: { x: '100%' },
  visible: { x: 0, transition: { duration: DURATION.base, ease: EASE_OUT } },
  exit: { x: '100%', transition: { duration: DURATION.fast, ease: EASE_OUT } },
};
