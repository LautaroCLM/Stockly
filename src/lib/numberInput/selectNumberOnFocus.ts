/**
 * Al entrar a un campo numérico (con click o Tab) se selecciona el número entero,
 * así lo que se escribe lo reemplaza en vez de quedar "20" cuando había un 0.
 */
function isNumberField(el: EventTarget | null): el is HTMLInputElement {
  if (!(el instanceof HTMLInputElement) || el.readOnly || el.disabled) return false;
  const mode = el.inputMode;
  return el.type === 'number' || mode === 'decimal' || mode === 'numeric';
}

let installed = false;

export function installSelectNumberOnFocus(): void {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  // El mouseup del mismo click deja el cursor en un punto y borra la selección: se evita una vez.
  let justFocused: HTMLInputElement | null = null;

  document.addEventListener('focusin', (e) => {
    if (!isNumberField(e.target)) return;
    const input = e.target;
    justFocused = input;
    input.select();
  });
  document.addEventListener('mouseup', (e) => {
    if (justFocused && e.target === justFocused) e.preventDefault();
    justFocused = null;
  });
  document.addEventListener('keydown', () => { justFocused = null; });
}
