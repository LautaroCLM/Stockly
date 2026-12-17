import React, { useLayoutEffect, useRef } from 'react';
import { ELASTIC_TIMING, elasticFrames, spanAt, type Span } from '@/lib/motion/elasticSpan';

interface SidebarPillProps {
  /** Contenedor de los módulos: la píldora busca adentro el que tiene `aria-current="page"`. */
  containerRef: React.RefObject<HTMLDivElement | null>;
  /** Módulo activo: al cambiar, la píldora se estira hasta él. */
  activeKey: string;
  /** Cambios de forma del menú (contraído, módulos visibles): la píldora se acomoda sin animar. */
  layoutKey: string;
}

interface Motion {
  from: Span;
  to: Span;
  start: number;
}

const clip = (s: Span, box: { height: number; left: number; right: number }): string =>
  `inset(${s.top}px ${box.right}px ${Math.max(0, box.height - s.bottom)}px ${box.left}px round 8px)`;

const prefersReducedMotion = (): boolean => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Indicador del módulo activo del modo ultra. Es una capa del alto de todo el menú recortada con
 * `clip-path` justo sobre el módulo activo; al navegar se anima el recorte con la Web Animations API,
 * sin volver a dibujar React en cada cuadro.
 */
export const SidebarPill: React.FC<SidebarPillProps> = ({ containerRef, activeKey, layoutKey }) => {
  const pillRef = useRef<HTMLDivElement>(null);
  const current = useRef<Span | null>(null);
  const motion = useRef<Motion | null>(null);

  // Mide el módulo activo (o null si el activo no está en el menú, como Mis preferencias)
  const measure = (): { span: Span; box: { height: number; left: number; right: number } } | null => {
    const container = containerRef.current;
    const active = container?.querySelector('[aria-current="page"]');
    if (!container || !active) return null;
    const c = container.getBoundingClientRect();
    const a = active.getBoundingClientRect();
    return {
      span: { top: a.top - c.top, bottom: a.bottom - c.top },
      box: { height: c.height, left: a.left - c.left, right: c.right - a.right },
    };
  };

  const place = (animate: boolean): void => {
    const pill = pillRef.current;
    if (!pill) return;
    const target = measure();
    pill.getAnimations().forEach((a) => a.cancel());
    if (!target) {
      pill.style.opacity = '0';
      current.current = null;
      motion.current = null;
      return;
    }
    const { span, box } = target;
    const now = performance.now();
    // Si venía moviéndose, sale desde donde está ahora (se puede interrumpir sin saltos)
    const from = motion.current ? spanAt(motion.current.from, motion.current.to, now - motion.current.start) : current.current;
    pill.style.opacity = '1';
    pill.style.clipPath = clip(span, box);
    current.current = span;
    if (!animate || !from || prefersReducedMotion()) {
      motion.current = null;
      return;
    }
    motion.current = { from, to: span, start: now };
    pill.animate(elasticFrames(from, span).map((s) => ({ clipPath: clip(s, box) })), {
      duration: ELASTIC_TIMING.trail,
      easing: 'linear',
    }).onfinish = () => { motion.current = null; };
  };

  // Al cambiar de módulo: se estira hasta el nuevo
  useLayoutEffect(() => place(true), [activeKey]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al cambiar la forma del menú o su tamaño: se acomoda al instante
  useLayoutEffect(() => {
    place(false);
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(() => place(false));
    observer.observe(container);
    return () => observer.disconnect();
  }, [layoutKey]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div
      ref={pillRef}
      aria-hidden
      className="absolute inset-0 pointer-events-none bg-primary/10"
      style={{ opacity: 0, boxShadow: 'inset 2px 0 0 rgb(var(--c-primary))' }}
    />
  );
};
