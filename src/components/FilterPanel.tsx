import { memo, useMemo, useState } from 'react';
import { Filter, X, Check, Calendar, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_TAXONOMY } from '../config/taxonomy';
import { useStore } from '../store/useStore';
import { useUI, DEFAULT_ADVANCED_FILTERS } from '../store/useUI';

interface FilterPanelProps {
  isOpen: boolean;
  onClose: () => void;
  /** Variante táctil: hoja sobre el dock y filas grandes. */
  touch?: boolean;
}

const KNOWN_REL_IDS = new Set(
  DEFAULT_TAXONOMY.flatMap(c => c.relationships.map(r => r.id.toLowerCase()))
);

const FilterPanel = ({ isOpen, onClose, touch = false }: FilterPanelProps) => {
  const activeFilterCategories = useStore(s => s.activeFilterCategories);
  const toggleFilterCategory = useStore(s => s.toggleFilterCategory);
  const clearFilterCategories = useStore(s => s.clearFilterCategories);
  const selectAllFilterCategories = useStore(s => s.selectAllFilterCategories);
  const deselectAllFilterCategories = useStore(s => s.deselectAllFilterCategories);
  const edges = useStore(s => s.edges);
  const nodes = useStore(s => s.nodes);

  const adv = useUI(s => s.advancedFilters);
  const setAdv = useUI(s => s.setAdvancedFilters);
  const resetAdv = useUI(s => s.resetAdvancedFilters);

  const [tab, setTab] = useState<'relations' | 'advanced'>('relations');

  const clusters = useMemo(
    () => nodes.filter(n => n.type === 'cluster'),
    [nodes]
  );

  if (!isOpen) return null;

  const selected = activeFilterCategories ?? [];
  const filterOn = activeFilterCategories !== null;
  const advActive =
    adv.gender !== '' ||
    adv.clusterId !== '' ||
    adv.nodeType !== '' ||
    adv.onlyWithoutPhoto ||
    adv.onlyIsolated ||
    adv.onlyWithBirthDate ||
    adv.temporalMode !== 'all';

  const unknownCount = edges.filter(
    e => !KNOWN_REL_IDS.has((e.semanticRelationshipType || '').toLowerCase())
  ).length;

  const categoryStats = [
    ...DEFAULT_TAXONOMY.map(cat => {
      const relIds = new Set(cat.relationships.map(r => r.id.toLowerCase()));
      const count = edges.filter(e =>
        relIds.has((e.semanticRelationshipType || '').toLowerCase())
      ).length;
      return {
        name: cat.name,
        count,
        color: cat.relationships[0]?.color || '#f97316',
      };
    }),
    ...(unknownCount > 0
      ? [{ name: 'Otros', count: unknownCount, color: '#9ca3af' }]
      : []),
  ];

  const allCategoryNames = categoryStats.map(c => c.name);

  return (
    <div
      {...(touch ? { 'data-bottom-ui': true } : {})}
      className={
        touch
          ? 'absolute inset-x-2 bottom-[92px] bg-surface rounded-3xl shadow-2xl border border-soft p-4 z-[45] animate-in fade-in slide-in-from-bottom-4 duration-200'
          : 'absolute top-16 right-4 sm:right-6 bg-surface backdrop-blur-md rounded-2xl shadow-2xl border border-soft p-4 w-76 sm:w-84 z-40 animate-in fade-in slide-in-from-top-4 duration-200'
      }
    >
      <div className="flex items-center justify-between pb-3 border-b border-[rgba(133,88,47,0.16)]">
        <div className="flex items-center gap-2">
          <Filter size={16} className="text-orange-600" />
          <h3 className="font-extrabold text-sm text-[#3b2418]">Filtros y Tiempo</h3>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Cerrar filtros"
          className="p-1 text-[#8b6f5c] hover:text-[#3b2418] hover:bg-orange-100/60 rounded-full transition-colors cursor-pointer"
        >
          <X size={16} />
        </button>
      </div>

      {/* Pestañas */}
      <div className="grid grid-cols-2 gap-1 p-1 bg-orange-100/60 rounded-xl mt-3">
        <button
          type="button"
          onClick={() => setTab('relations')}
          className={`py-1.5 rounded-lg text-xs font-extrabold transition-all cursor-pointer ${
            tab === 'relations'
              ? 'bg-white text-orange-700 shadow-xs'
              : 'text-[#8b6f5c] hover:text-[#3b2418]'
          }`}
        >
          Relaciones {filterOn ? `(${selected.length})` : ''}
        </button>
        <button
          type="button"
          onClick={() => setTab('advanced')}
          className={`py-1.5 rounded-lg text-xs font-extrabold flex items-center justify-center gap-1 transition-all cursor-pointer ${
            tab === 'advanced'
              ? 'bg-white text-orange-700 shadow-xs'
              : 'text-[#8b6f5c] hover:text-[#3b2418]'
          }`}
        >
          <SlidersHorizontal size={12} /> Avanzado {advActive ? '•' : ''}
        </button>
      </div>

      {tab === 'relations' ? (
        <>
          <div className="flex items-center gap-2 pt-3">
            <button
              type="button"
              onClick={() => selectAllFilterCategories(allCategoryNames)}
              className="flex-1 text-[11px] font-bold px-2 py-1.5 rounded-lg border border-orange-200 text-orange-800 bg-orange-50 hover:bg-orange-100 transition-colors cursor-pointer"
            >
              Seleccionar todo
            </button>
            <button
              type="button"
              onClick={deselectAllFilterCategories}
              className="flex-1 text-[11px] font-bold px-2 py-1.5 rounded-lg border border-orange-200/70 text-[#8b6f5c] bg-white hover:bg-orange-50 transition-colors cursor-pointer"
            >
              Deseleccionar todo
            </button>
          </div>

          <div
            className={`py-3 space-y-1.5 overflow-y-auto overscroll-contain ${
              touch ? 'max-h-[34vh]' : 'max-h-56'
            }`}
          >
            {categoryStats.map(cat => {
              const isSelected = selected.includes(cat.name);
              return (
                <button
                  key={cat.name}
                  type="button"
                  onClick={() => toggleFilterCategory(cat.name)}
                  className={`w-full flex items-center justify-between px-3 ${
                    touch ? 'py-3 min-h-[48px]' : 'py-2'
                  } rounded-xl text-xs font-bold transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-orange-50 text-orange-900 border border-orange-300'
                      : 'hover:bg-orange-50/50 text-[#3b2418] border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className={`w-4 h-4 rounded flex items-center justify-center border transition-colors ${
                        isSelected
                          ? 'bg-orange-500 border-orange-600 text-white'
                          : 'border-orange-200 bg-white'
                      }`}
                    >
                      {isSelected && <Check size={12} strokeWidth={3} />}
                    </div>
                    <div
                      className="w-2.5 h-2.5 rounded-full"
                      style={{ backgroundColor: cat.color }}
                    />
                    <span>{cat.name}</span>
                  </div>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full ${
                      isSelected
                        ? 'bg-orange-200/70 text-orange-900'
                        : 'bg-orange-100/60 text-[#8b6f5c]'
                    }`}
                  >
                    {cat.count}
                  </span>
                </button>
              );
            })}
          </div>
        </>
      ) : (
        <div
          className={`py-3 space-y-3 overflow-y-auto overscroll-contain text-xs ${
            touch ? 'max-h-[38vh]' : 'max-h-64'
          }`}
        >
          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#8b6f5c] uppercase block">Género</label>
            <select
              value={adv.gender}
              onChange={e => setAdv({ gender: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-orange-200 text-[#3b2418] font-medium outline-none"
            >
              <option value="">Todos los géneros</option>
              <option value="Mujer">Mujer</option>
              <option value="Hombre">Hombre</option>
              <option value="No binario">No binario</option>
              <option value="Fluido">Fluido</option>
              <option value="Otro">Otro</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#8b6f5c] uppercase block">Grupo</label>
            <select
              value={adv.clusterId}
              onChange={e => setAdv({ clusterId: e.target.value })}
              className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-orange-200 text-[#3b2418] font-medium outline-none"
            >
              <option value="">Todos los grupos</option>
              {clusters.map(c => (
                <option key={c.id} value={c.id}>
                  {c.data.semanticLabel || 'Grupo sin nombre'}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[10px] font-bold text-[#8b6f5c] uppercase block">Tipo de elemento</label>
            <select
              value={adv.nodeType}
              onChange={e => setAdv({ nodeType: e.target.value as any })}
              className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-orange-200 text-[#3b2418] font-medium outline-none"
            >
              <option value="">Todos</option>
              <option value="individual">Solo Personas</option>
              <option value="cluster">Solo Grupos</option>
              <option value="textAnnotation">Solo Textos</option>
              <option value="imageAnnotation">Solo Imágenes</option>
              <option value="arrowAnnotation">Solo Flechas</option>
            </select>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#3b2418]">
              <input
                type="checkbox"
                checked={adv.onlyWithoutPhoto}
                onChange={e => setAdv({ onlyWithoutPhoto: e.target.checked })}
                className="accent-orange-500"
              />
              Personas sin foto
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#3b2418]">
              <input
                type="checkbox"
                checked={adv.onlyIsolated}
                onChange={e => setAdv({ onlyIsolated: e.target.checked })}
                className="accent-orange-500"
              />
              Personas sin relaciones
            </label>
            <label className="flex items-center gap-2 cursor-pointer font-semibold text-[#3b2418]">
              <input
                type="checkbox"
                checked={adv.onlyWithBirthDate}
                onChange={e => setAdv({ onlyWithBirthDate: e.target.checked })}
                className="accent-orange-500"
              />
              Con fecha de nacimiento
            </label>
          </div>

          {/* Gestión temporal / Línea de tiempo */}
          <div className="border-t border-[rgba(133,88,47,0.14)] pt-2.5 space-y-1.5">
            <label className="text-[10px] font-bold text-orange-700 uppercase flex items-center gap-1">
              <Calendar size={12} /> Modo Temporal
            </label>
            <select
              value={adv.temporalMode}
              onChange={e => setAdv({ temporalMode: e.target.value as any })}
              className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-orange-200 text-[#3b2418] font-medium outline-none"
            >
              <option value="all">Todas las relaciones</option>
              <option value="active">Solo vigentes hoy</option>
              <option value="historical">Solo caducadas / históricas</option>
              <option value="atDate">Ver grafo en fecha...</option>
            </select>
            {adv.temporalMode === 'atDate' && (
              <input
                type="date"
                value={adv.atDate || DEFAULT_ADVANCED_FILTERS.atDate}
                onChange={e => setAdv({ atDate: e.target.value })}
                className="w-full px-2.5 py-1.5 rounded-xl bg-white border border-orange-200 text-[#3b2418] font-medium outline-none"
              />
            )}
          </div>
        </div>
      )}

      <div className="pt-3 border-t border-[rgba(133,88,47,0.16)] flex items-center justify-between">
        <span className="text-[11px] text-[#8b6f5c] font-semibold">
          {!filterOn && !advActive
            ? 'Mostrando todo'
            : `${filterOn ? `${selected.length} cat.` : 'Todas'} ${advActive ? '+ filtros' : ''}`}
        </span>
        {(filterOn || advActive) && (
          <button
            type="button"
            onClick={() => {
              clearFilterCategories();
              resetAdv();
            }}
            className="text-xs font-extrabold text-orange-600 hover:text-orange-800 transition-colors cursor-pointer"
          >
            Restablecer todo
          </button>
        )}
      </div>
    </div>
  );
};

export default memo(FilterPanel);
