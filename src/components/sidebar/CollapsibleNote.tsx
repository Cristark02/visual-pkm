import { useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { CARD_TITLE, FIELD } from '../../theme/classes';

interface CollapsibleNoteProps {
  title: string;
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  mono?: boolean;
}

/** Campo de texto largo dentro de una tarjeta plegable. */
export function CollapsibleNote({ title, value, onChange, placeholder, mono = false }: CollapsibleNoteProps) {
  const [open, setOpen] = useState(false);
  const titleId = useId();

  return (
    <div className="border border-soft rounded-2xl bg-(--panel) shrink-0">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        className={`${CARD_TITLE} flex items-center justify-between gap-2 w-full min-h-11 p-3.5 text-left rounded-2xl hover:bg-(--hover) cursor-pointer`}
      >
        <span id={titleId}>{title}</span>
        {open ? <ChevronUp size={16} className="shrink-0" aria-hidden /> : <ChevronDown size={16} className="shrink-0" aria-hidden />}
      </button>
      {open && (
        <div className="p-3 border-t border-soft">
          <textarea
            value={value}
            onChange={e => onChange(e.target.value)}
            rows={4}
            aria-labelledby={titleId}
            className={`${FIELD} resize-none ${mono ? 'font-mono' : ''}`}
            placeholder={placeholder}
          />
        </div>
      )}
    </div>
  );
}
