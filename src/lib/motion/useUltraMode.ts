import { useSyncExternalStore } from 'react';
import { isUltraModeActive, subscribeToLiteMode } from '@/lib/liteMode';

/** ¿Está elegido el modo ultra en este equipo? Se actualiza al cambiarlo en Mis preferencias. */
export const useUltraMode = (): boolean => useSyncExternalStore(subscribeToLiteMode, isUltraModeActive);
