import { prefersReducedMotion } from '@/lib/cartEffects';
import { useUltraMode } from './useUltraMode';

/** Props de animación que aceptan las series de Recharts (Area, Bar, Line, Pie). */
export interface ChartMotionProps {
  isAnimationActive?: boolean;
  animationBegin?: number;
  animationDuration?: number;
  animationEasing?: 'ease' | 'ease-in' | 'ease-out' | 'ease-in-out' | 'linear';
}

/**
 * Cómo se dibujan las series de un gráfico:
 *  - modo ultra: empiezan cuando la tarjeta ya entró y se trazan rápido, frenando suave al final;
 *  - "reducir movimiento": aparecen directo;
 *  - resto: el dibujo por defecto de Recharts.
 * `index` escalona varias series del mismo gráfico (la segunda empieza un poco después).
 */
export function useChartMotion(index = 0): ChartMotionProps {
  const ultra = useUltraMode();
  if (prefersReducedMotion()) return { isAnimationActive: false };
  if (!ultra) return {};
  return { animationBegin: 220 + index * 120, animationDuration: 900, animationEasing: 'ease-out' };
}
