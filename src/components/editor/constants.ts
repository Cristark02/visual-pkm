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

export const ARROW_HEAD_SHAPES: { id: NonNullable<ArrowStyle['headShape']>; label: string; icon: string }[] = [
  { id: 'triangle', label: '▶', icon: '▶' },
  { id: 'round', label: '●', icon: '●' },
  { id: 'diamond', label: '◆', icon: '◆' },
  { id: 'open', label: '>', icon: '>' },
];

export const ARROW_HEADS: { id: NonNullable<ArrowStyle['head']>; label: string }[] = [
  { id: 'end', label: 'Punta' },
  { id: 'both', label: 'Doble' },
  { id: 'none', label: 'Sin punta' },
];
