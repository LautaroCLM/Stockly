import { isDialogOpen, isTypingTarget } from '@/features/inventario/saleShortcuts';

export interface ShortcutGroup {
  title: string;
  items: { keys: string[]; label: string }[];
}

/** Atajos de teclado de Stockly, agrupados por dónde se usan. Es la lista que muestra la ayuda "?". */
export const SHORTCUT_GROUPS: ShortcutGroup[] = [
  {
    title: 'En cualquier pantalla',
    items: [
      { keys: ['Ctrl', 'K'], label: 'Buscar productos, clientes, ventas y pantallas' },
      { keys: ['Ctrl', 'B'], label: 'Contraer o expandir el menú lateral (PC)' },
      { keys: ['?'], label: 'Abrir esta ayuda' },
      { keys: ['Esc'], label: 'Cerrar la ventana o el menú abierto' },
      { keys: ['F11'], label: 'Pantalla completa (app de escritorio)' },
    ],
  },
  {
    title: 'Vender en Inventario',
    items: [
      { keys: ['F2'], label: 'Ir al buscador de la tabla (también "/")' },
      { keys: ['↑', '↓'], label: 'Moverse por los productos' },
      { keys: ['Enter'], label: 'Agregar el producto al carrito (también "+")' },
      { keys: ['−'], label: 'Quitar una unidad' },
      { keys: ['F4'], label: 'Abrir el carrito' },
    ],
  },
  {
    title: 'En el carrito y el cobro',
    items: [
      { keys: ['↑', '↓'], label: 'Elegir una línea' },
      { keys: ['+', '−'], label: 'Cambiar la cantidad' },
      { keys: ['Supr'], label: 'Quitar la línea' },
      { keys: ['F4'], label: 'Pasar al cobro y confirmar la venta' },
    ],
  },
  {
    title: 'En la búsqueda Ctrl+K',
    items: [
      { keys: ['↑', '↓'], label: 'Moverse por los resultados' },
      { keys: ['Enter'], label: 'Abrir el resultado' },
      { keys: ['Ctrl', 'Enter'], label: 'En un producto: agregarlo al carrito' },
    ],
  },
];

/**
 * ¿Esta tecla abre la ayuda? Solo "?" suelto (Shift+/), fuera de un campo de texto y sin otra ventana abierta:
 * si no, estorbaría al escribir un signo de pregunta.
 */
export function isHelpKey(
  e: { key: string; ctrlKey?: boolean; metaKey?: boolean; altKey?: boolean },
  target: EventTarget | null,
  doc: Document = document
): boolean {
  return e.key === '?' && !e.ctrlKey && !e.metaKey && !e.altKey && !isTypingTarget(target) && !isDialogOpen(doc);
}
