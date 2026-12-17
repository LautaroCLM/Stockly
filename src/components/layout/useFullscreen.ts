import { useEffect, useState } from 'react';
import { isFullscreenViewport } from '@/lib/fullscreen';

const read = () => isFullscreenViewport({
  innerWidth: window.innerWidth,
  innerHeight: window.innerHeight,
  screenWidth: window.screen.width,
  screenHeight: window.screen.height,
  hasFullscreenElement: document.fullscreenElement !== null,
});

/**
 * ¿Está la app en pantalla completa real (F11)? Mientras lo esté, la raíz de la página lleva la clase
 * `statusbar-on`, que sube los avisos emergentes para no tapar las pastillas del pie (ver index.css).
 */
export function useFullscreen(): boolean {
  const [isFullscreen, setIsFullscreen] = useState(read);

  useEffect(() => {
    const update = () => setIsFullscreen(read());
    window.addEventListener('resize', update);
    document.addEventListener('fullscreenchange', update);
    update();
    return () => {
      window.removeEventListener('resize', update);
      document.removeEventListener('fullscreenchange', update);
    };
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('statusbar-on', isFullscreen);
    return () => document.documentElement.classList.remove('statusbar-on');
  }, [isFullscreen]);

  return isFullscreen;
}
