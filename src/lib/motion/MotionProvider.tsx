import React, { useSyncExternalStore } from 'react';
import { LazyMotion, MotionConfig, domAnimation } from 'motion/react';
import { isLiteModeActive, subscribeToLiteMode } from '@/lib/liteMode';

/**
 * Configuración global de Motion para toda la app:
 *  - LazyMotion con domAnimation: carga solo lo necesario (animaciones y salida), sin gestos ni arrastre.
 *  - reducedMotion="user": con "reducir movimiento" activado, Motion omite los desplazamientos y escalas.
 *    Con el modo liviano activo se omiten siempre.
 */
export const MotionProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const lite = useSyncExternalStore(subscribeToLiteMode, isLiteModeActive);
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion={lite ? 'always' : 'user'}>{children}</MotionConfig>
    </LazyMotion>
  );
};
