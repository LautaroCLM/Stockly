/** Nombre para mostrar: el nombre del perfil o, si no hay, lo que está antes de la @ del email. */
export const displayNameFor = (userName?: string, userEmail?: string): string =>
  userName || (userEmail ? userEmail.split('@')[0] : 'Usuario');

/** Hasta dos iniciales para el círculo del perfil (ej. "Administrador Demo" → "AD"). */
export const initialsFor = (displayName: string): string =>
  displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]?.toUpperCase())
    .join('') || 'US';
