import { memo } from 'react';
import { UserPlus, FolderPlus, Undo2, Redo2, Filter, Type, Image, MoveUpRight, Search } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { FILTER_PANEL_ID, FILTER_TOGGLE_ID, useActiveFilterCount } from '../hooks/useActiveFilterCount';
import { NODE_BAR_SLOTS } from '../lib/nodeBarSlot';
import { placeNode } from '../lib/placeNode';
import type { NodeType } from '../types/store';

const ICON_TILE = 'console-tile tile-pill w-10 h-10 shrink-0 flex items-center justify-center text-ink cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed';
const TILE = 'h-10 min-w-10 shrink-0 flex items-center justify-center gap-1.5 px-3.5 tile-pill text-sm font-bold whitespace-nowrap cursor-pointer';
// Con el lienzo estrecho (panel abierto, ventana pequeña) quedan solo los iconos
const TILE_TEXT = 'hidden @5xl:inline';

// `data-label` es el rótulo que `dorfic` flotante pinta bajo cada icono (variants.css)
const ADD_BUTTONS: { type: NodeType; label: string; title: string; icon: typeof Type }[] = [
  { type: 'cluster', label: 'Grupo', title: 'Añadir grupo', icon: FolderPlus },
  { type: 'textAnnotation', label: 'Texto', title: 'Añadir texto flotante', icon: Type },
  { type: 'imageAnnotation', label: 'Sticker', title: 'Añadir imagen / sticker flotante', icon: Image },
  { type: 'arrowAnnotation', label: 'Flecha', title: 'Añadir flecha libre', icon: MoveUpRight },
];

const Toolbar = () => {
  const undo = useStore(s => s.undo);
  const redo = useStore(s => s.redo);
  const canUndo = useStore(s => s.past.length > 0);
  const canRedo = useStore(s => s.future.length > 0);
  const setSearchOpen = useUI(s => s.setSearchOpen);
  const filterOpen = useUI(s => s.filterOpen);
  const setFilterOpen = useUI(s => s.setFilterOpen);
  const filterCount = useActiveFilterCount();

  return (
    <div className="toolbar-root @container absolute inset-x-3 bottom-6 sm:bottom-8 z-30 flex flex-col items-center gap-2 pointer-events-none select-none">
      <div id={NODE_BAR_SLOTS.bottom} className="flex justify-center max-w-full empty:hidden" />
      <div role="toolbar" aria-label="Herramientas del mapa" className="pointer-events-auto app-toolbar bg-surface rounded-(--radius-toolbar) px-2.5 py-2 flex flex-wrap items-center justify-center gap-1.5 max-w-full">
        <div className="flex items-center gap-1 pr-1.5 border-r border-soft">
          <button type="button" onClick={undo} disabled={!canUndo} title="Deshacer (Ctrl+Z)" aria-label="Deshacer (Ctrl+Z)" data-label="Deshacer" className={ICON_TILE}>
            <Undo2 size={18} />
          </button>
          <button type="button" onClick={redo} disabled={!canRedo} title="Rehacer (Ctrl+Y)" aria-label="Rehacer (Ctrl+Y)" data-label="Rehacer" className={ICON_TILE}>
            <Redo2 size={18} />
          </button>
        </div>

        <button type="button" onClick={() => placeNode('individual')} title="Añadir persona" data-label="Persona" className={`${TILE} console-tile-accent font-extrabold`}>
          <UserPlus size={18} aria-hidden />
          <span><span className={TILE_TEXT}>Añadir </span>Persona</span>
        </button>

        {ADD_BUTTONS.map(({ type, label, title, icon: Icon }) => (
          <button key={type} type="button" onClick={() => placeNode(type)} title={title} aria-label={title} data-label={label} className={`${TILE} console-tile text-ink`}>
            <Icon size={18} className="text-accent-ink" aria-hidden />
            <span className={TILE_TEXT}>{label}</span>
          </button>
        ))}

        <div className="flex items-center gap-1 pl-1.5 border-l border-soft">
          <button type="button" onClick={() => setSearchOpen(true)} title="Buscar (Ctrl+K)" aria-label="Buscar (Ctrl+K)" data-label="Buscar" className={ICON_TILE}>
            <Search size={18} />
          </button>
          <button
            id={FILTER_TOGGLE_ID}
            type="button"
            onClick={() => setFilterOpen(!filterOpen)}
            title="Filtros y modo temporal"
            aria-label={filterCount > 0 ? `Filtros: ${filterCount} en uso` : 'Filtros'}
            data-label={filterCount > 0 ? `Filtros (${filterCount})` : 'Filtros'}
            aria-expanded={filterOpen}
            aria-controls={filterOpen ? FILTER_PANEL_ID : undefined}
            className={`${TILE} ${filterOpen || filterCount > 0 ? 'console-tile-accent' : 'console-tile text-ink'}`}
          >
            <Filter size={18} aria-hidden />
            <span className={TILE_TEXT}>Filtros</span>
            {filterCount > 0 && <span>({filterCount})</span>}
          </button>
        </div>
      </div>
    </div>
  );
};

export default memo(Toolbar);
