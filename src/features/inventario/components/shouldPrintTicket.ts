/** ¿Se anima el ticket como si saliera de una impresora? Solo con una venta recién hecha y el efecto activo. */
export function shouldPrintTicket(opts: { fresh: boolean; enabled: boolean; lite: boolean; reducedMotion: boolean }): boolean {
  return opts.fresh && opts.enabled && !opts.lite && !opts.reducedMotion;
}
