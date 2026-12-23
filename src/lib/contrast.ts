/** Luminancia relativa WCAG 2 de un color #rrggbb. */
const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map(i => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contrastRatio = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (hi + 0.05) / (lo + 0.05);
};

/**
 * Colores que casi desaparecen sobre un lienzo claro (`pale`) o sobre uno oscuro (`deep`): no llegan a 3:1.
 * Lo que no es #rrggbb queda sin clasificar.
 */
export const colorTone = (color: string): 'pale' | 'deep' | undefined => {
  const ratio = contrastRatio(color, '#000000');
  return ratio > 6 ? 'pale' : ratio < 5.1 ? 'deep' : undefined;
};

const LIGHT = '#ffffff';
const DARK = '#1b2838'; // --swatch-ink

/** Texto claro u oscuro, el que mejor se lea sobre el fondo dado (#rrggbb). */
export const readableInk = (background: string) =>
  contrastRatio(background, LIGHT) >= contrastRatio(background, DARK) ? LIGHT : DARK;
