import React, { useMemo } from 'react';
import { formatNumericText, parseNumericText } from '@/lib/motion/countUpText';
import { useAnimatedNumber } from '@/lib/motion/useAnimatedNumber';
import { useUltraMode } from '@/lib/motion/useUltraMode';

/** Lo que tarda en contar desde cero: largo a propósito, como un tablero que "carga" sus cifras. */
const COUNT_MS = 1100;

/**
 * Cifra ya formateada ("$ 4.560,00", "-92,3%", "3") que en modo ultra cuenta desde cero al aparecer
 * y hacia el valor nuevo cuando cambia. En los otros modos (y con "reducir movimiento") se muestra tal cual.
 * Los lectores de pantalla siempre reciben el valor final.
 */
export const CountUpText: React.FC<{ text: string }> = ({ text }) => {
  const ultra = useUltraMode();
  const shape = useMemo(() => parseNumericText(text), [text]);
  const shown = useAnimatedNumber(shape?.value ?? 0, ultra ? COUNT_MS : 0, ultra);

  if (!ultra || !shape) return <>{text}</>;
  return <span aria-label={text}>{formatNumericText(shape, shown)}</span>;
};
