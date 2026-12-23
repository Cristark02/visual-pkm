import type { ArrowStyle, ImageShape } from '../../types/store';

export const EDITOR_PALETTE = [
  '#ffffff', '#000000', '#ef4444', '#f97316', '#f59e0b', '#84cc16',
  '#10b981', '#06b6d4', '#3b82f6', '#6366f1', '#a855f7', '#ec4899',
];

export const NODE_ACCENT_COLORS = [
  '#f97316', // Naranja Consola
  '#818cf8', // Indigo
  '#fb7185', // Rose
  '#34d399', // Emerald
  '#fbbf24', // Amber
  '#38bdf8', // Sky
  '#a78bfa', // Violet
  '#f472b6', // Pink
  '#94a3b8', // Slate
];

const COLOR_NAMES: Record<string, string> = {
  '#ffffff': 'blanco', '#000000': 'negro', '#ef4444': 'rojo', '#f97316': 'naranja', '#f59e0b': 'ámbar',
  '#84cc16': 'lima', '#10b981': 'esmeralda', '#06b6d4': 'cian', '#3b82f6': 'azul', '#6366f1': 'índigo',
  '#a855f7': 'morado', '#ec4899': 'rosa fuerte',
  '#818cf8': 'índigo claro', '#fb7185': 'coral', '#34d399': 'verde menta', '#fbbf24': 'amarillo',
  '#38bdf8': 'celeste', '#a78bfa': 'violeta', '#f472b6': 'rosa', '#94a3b8': 'gris',
};

/** Nombre del color para rótulos y lectores de pantalla. */
export const colorName = (hex: string) => COLOR_NAMES[hex.toLowerCase()] ?? hex;

export const IMAGE_SHAPES_LIST: { id: ImageShape; label: string; shortLabel?: string }[] = [
  { id: 'square', label: 'Cuadrada' },
  { id: 'rounded', label: 'Redondeada' },
  { id: 'circle', label: 'Círculo' },
  { id: 'star', label: 'Estrella' },
  { id: 'heart', label: 'Corazón' },
];

export const ARROW_DASHES: { id: NonNullable<ArrowStyle['dash']>; label: string }[] = [
  { id: 'solid', label: 'Continua' },
  { id: 'dashed', label: 'Rayas' },
  { id: 'dotted', label: 'Puntos' },
];

export const ARROW_HEAD_SHAPES: { id: NonNullable<ArrowStyle['headShape']>; label: string; icon: string; name: string }[] = [
  { id: 'triangle', label: '▶', icon: '▶', name: 'triángulo' },
  { id: 'round', label: '●', icon: '●', name: 'redonda' },
  { id: 'diamond', label: '◆', icon: '◆', name: 'rombo' },
  { id: 'open', label: '>', icon: '>', name: 'abierta' },
];

export const ARROW_HEADS: { id: NonNullable<ArrowStyle['head']>; label: string }[] = [
  { id: 'end', label: 'Punta' },
  { id: 'both', label: 'Doble' },
  { id: 'none', label: 'Sin punta' },
];
