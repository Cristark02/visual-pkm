/**
 * Estéticas (`data-style`), sus variantes (`data-variant`) y paletas (`data-palette`) de la app. Plan y normas: TEMAS.md
 * La elección es del navegador, no del documento: nunca va en state.json ni en el historial.
 *
 * index.html repite estas listas en un script para aplicar la elección antes de pintar;
 * theme.test.ts comprueba que coinciden.
 */
interface Look {
  scheme: 'light' | 'dark';
  /** Color de fondo del lienzo: tiñe la barra del navegador en móvil. */
  canvas: string;
}

// `available`: su anatomía ya está hecha y se puede elegir
export const STYLES = [
  { id: 'saas', name: 'SaaS', available: true, scheme: 'light', canvas: '#f8fafc' },
  { id: 'dorfic', name: 'DORFIC', available: true, scheme: 'light', canvas: '#fff8ee' },
  { id: 'aero', name: 'Aero', available: true, scheme: 'light', canvas: '#e3f4fb' },
  { id: 'win95', name: 'Windows 95', available: true, scheme: 'light', canvas: '#008080' },
] as const satisfies readonly (Look & { id: string; name: string; available: boolean })[];

/** Solo actúan con `saas`; las demás estéticas tienen colores propios. `panel` y `accent` son la muestra del selector. */
export const PALETTES = [
  { id: 'light', name: 'Clara', scheme: 'light', canvas: '#f8fafc', panel: '#ffffff', accent: '#2563eb' },
  { id: 'catppuccin-latte', name: 'Catppuccin Latte', scheme: 'light', canvas: '#eff1f5', panel: '#e6e9ef', accent: '#8839ef' },
  { id: 'solarized-light', name: 'Solarized Light', scheme: 'light', canvas: '#fdf6e3', panel: '#eee8d5', accent: '#077bc1' },
  { id: 'dark', name: 'Oscura', scheme: 'dark', canvas: '#0f172a', panel: '#1e293b', accent: '#60a5fa' },
  { id: 'catppuccin-mocha', name: 'Catppuccin Mocha', scheme: 'dark', canvas: '#1e1e2e', panel: '#181825', accent: '#cba6f7' },
  { id: 'dracula', name: 'Dracula', scheme: 'dark', canvas: '#282a36', panel: '#21222c', accent: '#bd93f9' },
  { id: 'nord', name: 'Nord', scheme: 'dark', canvas: '#2e3440', panel: '#3b4252', accent: '#88c0d0' },
  { id: 'tokyo-night', name: 'Tokyo Night', scheme: 'dark', canvas: '#1a1b26', panel: '#16161e', accent: '#7aa2f7' },
  { id: 'gruvbox-dark', name: 'Gruvbox Dark', scheme: 'dark', canvas: '#282828', panel: '#3c3836', accent: '#fe8019' },
  { id: 'monokai', name: 'Monokai', scheme: 'dark', canvas: '#272822', panel: '#1e1f1c', accent: '#a6e22e' },
] as const satisfies readonly (Look & { id: string; name: string; panel: string; accent: string })[];

/**
 * Dos versiones de la misma estética. La primera es la de por defecto: el aspecto original, sin reglas propias.
 * La otra solo añade las suyas en variants.css. `saas` no tiene: usa paletas.
 */
export const VARIANTS = {
  dorfic: [
    { id: 'solid', name: 'Sólido', scheme: 'light', canvas: '#fff8ee' },
    { id: 'floating', name: 'Flotante', scheme: 'light', canvas: '#fff8ee' },
  ],
  aero: [
    { id: 'solid', name: 'Sólido', scheme: 'light', canvas: '#e3f4fb' },
    { id: 'glass', name: 'Transparente', scheme: 'light', canvas: '#e3f4fb' },
  ],
  win95: [
    { id: 'classic', name: 'Clásico', scheme: 'light', canvas: '#008080' },
    { id: 'slate', name: 'Pizarra', scheme: 'light', canvas: '#3d4b5c' },
  ],
} as const satisfies Partial<Record<(typeof STYLES)[number]['id'], readonly (Look & { id: string; name: string })[]>>;

export type StyleId = (typeof STYLES)[number]['id'];
export type PaletteId = (typeof PALETTES)[number]['id'];

export type VariantStyle = keyof typeof VARIANTS;
export type VariantId = (typeof VARIANTS)[VariantStyle][number]['id'];

/** Cada estética recuerda su variante. */
export type Variants = { [S in VariantStyle]: (typeof VARIANTS)[S][number]['id'] };

export interface Theme {
  style: StyleId;
  palette: PaletteId;
  variants: Variants;
}

export const STYLE_KEY = 'visual-pkm:style';
export const PALETTE_KEY = 'visual-pkm:palette';
/** Una clave por estética: `visual-pkm:variant-dorfic`... */
export const variantKey = (style: VariantStyle) => `visual-pkm:variant-${style}`;
export const DEFAULT_THEME: Theme = {
  style: 'dorfic',
  palette: 'light',
  variants: { dorfic: 'solid', aero: 'solid', win95: 'classic' },
};

const VARIANT_STYLES = Object.keys(VARIANTS) as VariantStyle[];
export const hasVariants = (style: StyleId): style is VariantStyle => style in VARIANTS;

// localStorage puede estar bloqueado: leerlo o escribirlo lanza un error
function read(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

// Sin paleta guardada se sigue al sistema; al elegir cualquier cosa en el selector queda fijada
const systemPalette = (): PaletteId =>
  window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : DEFAULT_THEME.palette;

function readVariants(): Variants {
  const entries = VARIANT_STYLES.map(style => {
    const saved = read(variantKey(style));
    return [style, VARIANTS[style].find(v => v.id === saved)?.id ?? DEFAULT_THEME.variants[style]];
  });
  return Object.fromEntries(entries) as Variants;
}

/** Elección guardada. Lo desconocido o aún no disponible cae al valor por defecto. */
export function readTheme(): Theme {
  const style = read(STYLE_KEY);
  const palette = read(PALETTE_KEY);
  return {
    style: STYLES.find(s => s.id === style && s.available)?.id ?? DEFAULT_THEME.style,
    palette: PALETTES.find(p => p.id === palette)?.id ?? systemPalette(),
    variants: readVariants(),
  };
}

export function saveTheme({ style, palette, variants }: Theme) {
  try {
    localStorage.setItem(STYLE_KEY, style);
    localStorage.setItem(PALETTE_KEY, palette);
    for (const s of VARIANT_STYLES) localStorage.setItem(variantKey(s), variants[s]);
  } catch {
    // Sin almacenamiento, la elección dura hasta recargar
  }
}

export function applyTheme({ style, palette, variants }: Theme) {
  const variant = hasVariants(style) ? variants[style] : undefined;
  const look: Look = hasVariants(style)
    ? VARIANTS[style].find(v => v.id === variant)!
    : PALETTES.find(p => p.id === palette)!;
  const root = document.documentElement;
  root.dataset.style = style;
  root.dataset.palette = palette;
  if (variant) root.dataset.variant = variant;
  else delete root.dataset.variant;
  root.style.colorScheme = look.scheme;
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', look.canvas);
}
