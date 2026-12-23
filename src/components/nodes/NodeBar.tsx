import type { CSSProperties, ReactNode } from 'react';

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

/** Barra de edición de un nodo (solo con ratón; en táctil se usa Studio). Sus clics no llegan al nodo. */
export function NodeBar({ label, className = '', style, children }: { label: string; className?: string; style?: CSSProperties; children: ReactNode }) {
  return (
    <div
      role="toolbar"
      aria-label={label}
      onClick={stop}
      onDoubleClick={stop}
      className={`nodrag nopan bg-surface border border-soft rounded-2xl px-2 py-1.5 text-ink ${className}`}
      style={style}
    >
      {children}
    </div>
  );
}

export function BarGroup({ children }: { children: ReactNode }) {
  return <div className="flex items-center gap-0.5 border-l border-soft pl-1.5">{children}</div>;
}

interface BarButtonProps {
  /** Nombre accesible y texto de ayuda. */
  label: string;
  onClick: () => void;
  /** Sin valor cuando el botón es una acción y no una opción marcada. */
  active?: boolean;
  danger?: boolean;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function BarButton({ label, onClick, active, danger, className = '', style, children }: BarButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={label}
      aria-label={label}
      aria-pressed={active}
      className={`min-w-8 h-8 px-1.5 shrink-0 rounded-lg border flex items-center justify-center gap-1 text-xs font-bold whitespace-nowrap cursor-pointer active:translate-y-px ${
        active ? 'bg-orange-100 border-(--accent-ink)' : 'border-transparent hover:bg-orange-100'
      } ${danger ? 'text-danger' : ''} ${className}`}
      style={style}
    >
      {children}
    </button>
  );
}

interface BarRangeProps {
  label: string;
  title: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
}

export function BarRange({ label, title, onChange, ...range }: BarRangeProps) {
  return (
    <label className="flex items-center gap-1 text-[11px] font-bold text-muted" title={title}>
      {label}
      <input
        type="range"
        {...range}
        aria-label={title}
        onChange={e => onChange(parseFloat(e.target.value))}
        className="w-18 h-6 accent-(--accent-ink) cursor-pointer"
      />
    </label>
  );
}

export function BarColor({ title, value, onChange, children }: { title: string; value: string; onChange: (value: string) => void; children?: ReactNode }) {
  return (
    <label className="flex items-center gap-1 text-xs font-bold text-muted" title={title}>
      {children}
      <input
        type="color"
        value={value}
        aria-label={title}
        onChange={e => onChange(e.target.value)}
        className="w-7 h-7 rounded-lg cursor-pointer bg-transparent border-0 p-0"
      />
    </label>
  );
}
