/** Qué tipo de cambio es: define el ícono y la etiqueta en el cartel. */
export type ReleaseItemKind = 'new' | 'improved' | 'fixed';

export interface ReleaseItem {
  kind: ReleaseItemKind;
  title: string;
  detail: string;
}

/** Una tanda de novedades que llega con una actualización. */
export interface Release {
  /** Identificador único y estable: se guarda en la PC como "ya visto". */
  id: string;
  /** Fecha de publicación (AAAA-MM-DD). */
  date: string;
  title: string;
  items: readonly ReleaseItem[];
}
