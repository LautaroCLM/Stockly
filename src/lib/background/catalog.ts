/**
 * Fondos de fábrica del modo ultra. Vienen con la app (public/backgrounds): no ocupan espacio en la
 * base y no se descargan hasta que alguien los elige (la PWA no los guarda de antemano).
 * Fotos con Licencia de Unsplash (uso comercial libre); el crédito se muestra igual, por cortesía.
 */
export interface BackgroundImage {
  id: string;
  label: string;
  src: string;
  thumb: string;
  author: string;
  authorUrl: string;
}

const unsplash = (user: string) => `https://unsplash.com/@${user}?utm_source=stockly&utm_medium=referral`;

export const BACKGROUND_IMAGES: readonly BackgroundImage[] = [
  { id: 'leaves', label: 'Hojas', src: '/backgrounds/leaves.webp', thumb: '/backgrounds/thumbs/leaves.webp', author: 'Byron Johnson', authorUrl: unsplash('byronj') },
  { id: 'ferns', label: 'Helechos', src: '/backgrounds/ferns.webp', thumb: '/backgrounds/thumbs/ferns.webp', author: 'Spruce', authorUrl: unsplash('sprucejpg') },
  { id: 'mountain-fog', label: 'Niebla', src: '/backgrounds/mountain-fog.webp', thumb: '/backgrounds/thumbs/mountain-fog.webp', author: 'Adrien Tutin', authorUrl: unsplash('adrientutinphoto') },
  { id: 'violet-gradient', label: 'Violeta', src: '/backgrounds/violet-gradient.webp', thumb: '/backgrounds/thumbs/violet-gradient.webp', author: 'Codioful', authorUrl: unsplash('codioful') },
];

export const findBackgroundImage = (id: string): BackgroundImage | undefined => BACKGROUND_IMAGES.find((b) => b.id === id);
