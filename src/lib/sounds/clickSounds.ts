import { isUiSound, playUiSound, type UiSound } from './ui';

/** Elementos que suenan al presionarlos. */
const PRESSABLE = [
  'button', 'a[href]', 'summary', 'select', 'label',
  'input[type="checkbox"]', 'input[type="radio"]', 'input[type="submit"]', 'input[type="button"]',
  '[role="button"]', '[role="tab"]', '[role="radio"]', '[role="switch"]', '[role="checkbox"]',
  '[role="menuitem"]', '[role="option"]', '[data-sound]',
].join(',');

/** Decide el sonido según lo pedido con `data-sound` y el tipo de control. */
export function resolveSound(chosen: string | null | undefined, isToggle: boolean): UiSound | null {
  if (chosen === 'none') return null;
  if (chosen && isUiSound(chosen)) return chosen;
  return isToggle ? 'toggle' : 'tap';
}

/**
 * Elige el sonido de un elemento presionado. Un ancestro puede elegir otro con `data-sound="nav"`
 * o silenciarlo con `data-sound="none"`. Los deshabilitados no suenan.
 */
export function soundForTarget(target: Element): UiSound | null {
  const el = target.closest(PRESSABLE);
  if (!el) return null;
  if (el.matches(':disabled, [aria-disabled="true"]')) return null;
  const chosen = target.closest('[data-sound]')?.getAttribute('data-sound');
  return resolveSound(chosen, el.matches('[role="switch"], [role="checkbox"], input[type="checkbox"]'));
}

/**
 * Un solo oyente para toda la app: suena al apoyar el dedo o el mouse (no al soltar), que es
 * cuando la persona espera la respuesta. Cada botón no tiene que hacer nada para sonar.
 */
export function installClickSounds(): void {
  document.addEventListener(
    'pointerdown',
    (event) => {
      if (event.button !== 0 || !(event.target instanceof Element)) return;
      const sound = soundForTarget(event.target);
      if (sound) playUiSound(sound);
    },
    { capture: true, passive: true },
  );
}
