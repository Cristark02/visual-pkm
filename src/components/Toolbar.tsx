import { memo } from 'react';
import { UserPlus, FolderPlus, Undo2, Redo2, Filter, Type, Image, MoveUpRight, Search } from 'lucide-react';
import { useStore } from '../store/useStore';
import { useUI } from '../store/useUI';
import { placeNode } from '../lib/placeNode';
import type { NodeType } from '../types/store';

interface ToolbarProps {
  onToggleFilter?: () => void;
  isFilterOpen?: boolean;
}

const Toolbar = ({ onToggleFilter, isFilterOpen }: ToolbarProps) => {
  const undo = useStore(s => s.undo);
  const redo = useStore(s => s.redo);
  const pastCount = useStore(s => s.past.length);
  const futureCount = useStore(s => s.future.length);
  const activeFilterCategories = useStore(s => s.activeFilterCategories);
  const setSearchOpen = useUI(s => s.setSearchOpen);
  const adv = useUI(s => s.advancedFilters);

  const filterActive =
    activeFilterCategories !== null ||
    adv.gender !== '' ||
    adv.clusterId !== '' ||
    adv.nodeType !== '' ||
    adv.onlyWithoutPhoto ||
    adv.onlyIsolated ||
    adv.onlyWithBirthDate ||
    adv.temporalMode !== 'all';

  const handleAddNode = (type: NodeType) => placeNode(type);

  return (
    <div className="select-none absolute bottom-6 sm:bottom-8 left-1/2 -translate-x-1/2 bg-surface backdrop-blur-md px-2.5 py-2 rounded-3xl border border-soft flex items-center gap-1.5 z-30 transition-all max-w-[95vw] overflow-x-auto">
      {/* Undo / Redo */}
      <div className="flex items-center gap-1 pr-1.5 border-r border-[rgba(133,88,47,0.16)]">
        <button
          type="button"
          onClick={undo}
          disabled={pastCount === 0}
          title="Deshacer (Ctrl+Z)"
          aria-label="Deshacer"
          className={`p-2 rounded-xl transition-all ${
            pastCount > 0
              ? 'console-tile text-[#3b2418] cursor-pointer'
              : 'text-[#8b6f5c]/40 cursor-not-allowed'
          }`}
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          onClick={redo}
          disabled={futureCount === 0}
          title="Rehacer (Ctrl+Y)"
          aria-label="Rehacer"
          className={`p-2 rounded-xl transition-all ${
            futureCount > 0
              ? 'console-tile text-[#3b2418] cursor-pointer'
              : 'text-[#8b6f5c]/40 cursor-not-allowed'
          }`}
        >
          <Redo2 size={16} />
        </button>
      </div>

      {/* Add Persona (botón principal naranja consola) */}
      <button
        type="button"
        onClick={() => handleAddNode('individual')}
        className="console-tile-accent flex items-center gap-1.5 px-3.5 py-2 rounded-2xl text-xs sm:text-sm font-extrabold cursor-pointer whitespace-nowrap"
      >
        <UserPlus size={16} />
        <span className="hidden sm:inline">Añadir Persona</span>
        <span className="sm:hidden">Persona</span>
      </button>

      {/* Add Grupo */}
      <button
        type="button"
        onClick={() => handleAddNode('cluster')}
        className="console-tile flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-bold text-[#3b2418] cursor-pointer whitespace-nowrap"
      >
        <FolderPlus size={16} className="text-orange-600" />
        <span className="hidden sm:inline">Grupo</span>
        <span className="sm:hidden">Grupo</span>
      </button>

      {/* Add Texto (Stories) */}
      <button
        type="button"
        onClick={() => handleAddNode('textAnnotation')}
        className="console-tile flex items-center gap-1.5 px-2.5 py-2 text-xs sm:text-sm font-bold text-[#3b2418] cursor-pointer whitespace-nowrap"
        title="Añadir Texto flotante"
      >
        <Type size={16} className="text-rose-500" />
        <span className="hidden sm:inline">Texto</span>
      </button>

      {/* Add Sticker / Foto */}
      <button
        type="button"
        onClick={() => handleAddNode('imageAnnotation')}
        className="console-tile flex items-center gap-1.5 px-2.5 py-2 text-xs sm:text-sm font-bold text-[#3b2418] cursor-pointer whitespace-nowrap"
        title="Añadir Imagen / Sticker flotante"
      >
        <Image size={16} className="text-emerald-600" />
        <span className="hidden sm:inline">Sticker</span>
      </button>

      {/* Add Flecha libre */}
      <button
        type="button"
        onClick={() => handleAddNode('arrowAnnotation')}
        className="console-tile flex items-center gap-1.5 px-2.5 py-2 text-xs sm:text-sm font-bold text-[#3b2418] cursor-pointer whitespace-nowrap"
        title="Añadir flecha libre"
      >
        <MoveUpRight size={16} className="text-amber-600" />
        <span className="hidden sm:inline">Flecha</span>
      </button>

      {/* Buscar + Filtros */}
      <div className="flex items-center gap-1 pl-1.5 border-l border-[rgba(133,88,47,0.16)]">
        <button
          type="button"
          onClick={() => setSearchOpen(true)}
          title="Buscar (Ctrl+K)"
          aria-label="Buscar en el mapa"
          className="console-tile p-2 text-[#3b2418] cursor-pointer"
        >
          <Search size={15} />
        </button>

        {onToggleFilter && (
          <button
            type="button"
            onClick={onToggleFilter}
            title="Filtros y modo temporal"
            className={`flex items-center gap-1 px-3 py-2 rounded-2xl text-xs font-extrabold transition-all cursor-pointer ${
              isFilterOpen || filterActive
                ? 'console-tile-accent'
                : 'console-tile text-[#3b2418]'
            }`}
          >
            <Filter size={15} />
            <span className="hidden sm:inline">Filtros</span>
            {filterActive && !isFilterOpen && (
              <span className="w-2 h-2 rounded-full bg-amber-300" />
            )}
          </button>
        )}
      </div>
    </div>
  );
};

export default memo(Toolbar);
