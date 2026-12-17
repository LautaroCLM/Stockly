/**
 * Movimiento "elástico" de un indicador vertical (la píldora del menú), como en los dashboards de referencia:
 * el borde que va adelante llega rápido y el de atrás lo alcanza después, así el indicador se estira
 * hacia el destino y se vuelve a encoger. Todo en píxeles desde el borde de arriba del contenedor.
 */
export interface Span {
  top: number;
  bottom: number;
}

export interface ElasticTiming {
  /** Duración del borde que va adelante (ms). */
  lead: number;
  /** Duración del borde de atrás (ms); es también la duración total. */
  trail: number;
}

export const ELASTIC_TIMING: ElasticTiming = { lead: 260, trail: 440 };

/** Curva de salida fuerte (arranca rápido y frena suave): responde al instante. */
export const easeOutQuart = (t: number): number => 1 - (1 - Math.min(1, Math.max(0, t))) ** 4;

const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/** Dónde está el indicador `elapsed` ms después de salir de `from` hacia `to`. */
export function spanAt(from: Span, to: Span, elapsed: number, timing: ElasticTiming = ELASTIC_TIMING): Span {
  const movingDown = to.top >= from.top;
  const fast = easeOutQuart(elapsed / timing.lead);
  const slow = easeOutQuart(elapsed / timing.trail);
  return {
    top: lerp(from.top, to.top, movingDown ? slow : fast),
    bottom: lerp(from.bottom, to.bottom, movingDown ? fast : slow),
  };
}

/** Cuadros intermedios repartidos en el tiempo, para animarlos con la Web Animations API (fuera de React). */
export function elasticFrames(from: Span, to: Span, samples = 24, timing: ElasticTiming = ELASTIC_TIMING): Span[] {
  return Array.from({ length: samples + 1 }, (_, i) => spanAt(from, to, (timing.trail * i) / samples, timing));
}
