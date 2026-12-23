import { Check } from 'lucide-react';
import { colorName } from './editor/constants';

interface ColorSwatchProps {
  color: string;
  onClick: () => void;
  /** Sin valor cuando el color es una acción y no una opción marcada. */
  selected?: boolean;
  title?: string;
}

/** Círculo de color con zona de pulsación mayor que el dibujo; el elegido lleva borde y marca. */
export default function ColorSwatch({ color, onClick, selected, title }: ColorSwatchProps) {
  const name = title ?? `Color ${colorName(color)}`;
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={name}
      aria-pressed={selected}
      title={name}
      className="w-8 h-8 shrink-0 rounded-full flex items-center justify-center cursor-pointer active:translate-y-px"
    >
      <span
        className={`w-6 h-6 rounded-full flex items-center justify-center text-(--swatch-ink) ${selected ? 'border-2 border-(--ink)' : 'border border-soft'}`}
        style={{ backgroundColor: color }}
      >
        {selected && <Check size={14} strokeWidth={3} aria-hidden />}
      </span>
    </button>
  );
}
