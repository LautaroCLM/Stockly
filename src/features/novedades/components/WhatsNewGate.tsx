import React, { useCallback, useState } from 'react';
import { AnimatePresence } from 'motion/react';
import { RELEASES } from '../releases';
import { pendingReleases, readSeenState, writeSeenRelease } from '../seenRelease';
import { WhatsNewModal } from './WhatsNewModal';

/**
 * Muestra las novedades que esta PC no vio. Va dentro del espacio de trabajo (con sesión iniciada).
 * Con la versión vieja abierta no hay nada nuevo en la lista; al tocar "Actualizar" en el aviso de
 * siempre, la app se recarga con la lista nueva y este cartel aparece una vez.
 */
export const WhatsNewGate: React.FC = () => {
  const [pending, setPending] = useState(() => {
    const { seenId, usedBefore } = readSeenState();
    const list = pendingReleases(RELEASES, seenId, usedBefore);
    // PC nueva: se marca todo como visto para que la próxima novedad sí aparezca
    const [latest] = RELEASES;
    if (list.length === 0 && latest && seenId !== latest.id) writeSeenRelease(latest.id);
    return list;
  });

  const close = useCallback(() => {
    const [latest] = RELEASES;
    if (latest) writeSeenRelease(latest.id);
    setPending([]);
  }, []);

  return <AnimatePresence>{pending.length > 0 && <WhatsNewModal releases={pending} onClose={close} />}</AnimatePresence>;
};
