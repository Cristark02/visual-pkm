import { useLayoutEffect, useState } from 'react';
import type { CSSProperties, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { useReactFlow } from 'reactflow';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { entityRect, headerOverlap } from '../../lib/viewport';
import { NODE_BAR_SLOTS, pickNodeBarSlot } from '../../lib/nodeBarSlot';

const stop = (e: React.SyntheticEvent) => e.stopPropagation();

// Las flechas del teclado sobre un botón de la barra moverían el nodo. El resto debe llegar a `window` (Ctrl+Z, Escape...).
const stopArrows = (e: React.KeyboardEvent) => { if (e.key.startsWith('Arrow')) e.stopPropagation(); };

interface NodeBarProps {
  nodeId: string;
  label: string;
  children: ReactNode;
}

/**
 * Barra de edición del nodo seleccionado (solo con ratón; en táctil se usa Studio).
 * Se dibuja en un hueco fijo de la pantalla, fuera del nodo y del zoom: cambiar el tamaño del nodo nunca la mueve.
 * Va arriba, o sobre la barra de herramientas si el nodo está arriba. Se decide al abrirla y no cambia mientras siga abierta.
 * Con varios nodos seleccionados no aparece: manda `SelectionToolbar`.
 */
export function NodeBar({ nodeId, label, children }: NodeBarProps) {
  const flow = useReactFlow();
  const onlySelected = useUI(s => s.selectedIds.length === 1 && s.selectedIds[0] === nodeId);
  const [slot, setSlot] = useState<HTMLElement | null>(null);

  useLayoutEffect(() => {
    if (!onlySelected) { setSlot(null); return; }
    const rect = entityRect(nodeId, 'node', useStore.getState().nodes, []);
    const { y, zoom } = flow.getViewport();
    const canvasHeight = document.querySelector('.react-flow')?.clientHeight ?? 0;
    const side = rect ? pickNodeBarSlot(rect.y * zoom + y, (rect.y + rect.h) * zoom + y, canvasHeight, headerOverlap()) : 'top';
    setSlot(document.getElementById(NODE_BAR_SLOTS[side]));
  }, [onlySelected, nodeId, flow]);

  if (!onlySelected || !slot) return null;

  // Los eventos de React suben por el portal hasta el nodo: se cortan aquí
  return createPortal(
    <div
      role="toolbar"
      aria-label={label}
      onPointerDown={stop}
      onPointerMove={stop}
      onPointerUp={stop}
      onMouseDown={stop}
      onClick={stop}
      onDoubleClick={stop}
      onContextMenu={stop}
      onKeyDown={stopArrows}
      className="pointer-events-auto select-none max-w-4xl flex flex-wrap items-center justify-center gap-x-2 gap-y-1 bg-surface rounded-2xl px-2 py-1.5 text-ink"
    >
      {children}
    </div>,
    slot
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
      className={`bar-button min-w-8 h-8 px-1.5 shrink-0 rounded-lg border flex items-center justify-center gap-1 text-xs font-bold whitespace-nowrap cursor-pointer active:translate-y-px ${
        active ? 'is-active' : 'border-transparent hover:bg-(--hover-strong)'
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
