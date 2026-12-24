import { memo, useId, useMemo, useState } from 'react';
import { Filter, X, Check, Calendar, SlidersHorizontal } from 'lucide-react';
import { DEFAULT_TAXONOMY } from '../config/taxonomy';
import { useStore } from '../store/useStore';
import { useUI, DEFAULT_ADVANCED_FILTERS, type AdvancedFilterCriteria } from '../store/useUI';
import { countActiveFilters, countAdvancedFilters, OTHER_CATEGORY } from '../lib/graphFilters';
import { FILTER_PANEL_ID, FILTER_TOGGLE_ID } from '../hooks/useActiveFilterCount';
import { CARD_TITLE, FIELD, FIELD_LABEL } from '../theme/classes';

const KNOWN_REL_IDS = new Set(
  DEFAULT_TAXONOMY.flatMap(c => c.relationships.map(r => r.id.toLowerCase()))
);

const CHECKS: { key: 'onlyWithoutPhoto' | 'onlyIsolated' | 'onlyWithBirthDate'; label: string }[] = [
  { key: 'onlyWithoutPhoto', label: 'Personas sin foto' },
  { key: 'onlyIsolated', label: 'Personas sin relaciones' },
  { key: 'onlyWithBirthDate', label: 'Con fecha de nacimiento' },
];

interface FilterPanelProps {
  /** Variante táctil: hoja sobre el dock y filas grandes. */
  touch?: boolean;
}

const FilterPanel = ({ touch = false }: FilterPanelProps) => {
  const isOpen = useUI(s => s.filterOpen);
  const setFilterOpen = useUI(s => s.setFilterOpen);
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
  const ids = useId();

  const clusters = useMemo(
    () => nodes.filter(n => n.type === 'cluster'),
    [nodes]
  );

  if (!isOpen) return null;

  const close = () => {
    document.getElementById(FILTER_TOGGLE_ID)?.focus();
    setFilterOpen(false);
  };

  const selected = activeFilterCategories ?? [];
  const filterOn = activeFilterCategories !== null;
  const advCount = countAdvancedFilters(nodes, adv);
  const total = countActiveFilters(nodes, edges, activeFilterCategories, adv);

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
        color: cat.relationships[0]?.color || 'var(--minimap-node)',
      };
    }),
    ...(unknownCount > 0
      ? [{ name: OTHER_CATEGORY, count: unknownCount, color: '#9ca3af' }]
      : []),
  ];

  const allCategoryNames = categoryStats.map(c => c.name);

  const tabClass = (active: boolean) =>
    `flat-key min-h-10 rounded-xl text-xs font-extrabold text-ink flex items-center justify-center gap-1.5 cursor-pointer border ${
      active ? 'bg-(--panel) border-(--accent-ink)' : 'border-transparent hover:bg-(--hover)'
    }`;
  const rowHeight = touch ? 'min-h-12' : 'min-h-10';

  return (
    <section
      id={FILTER_PANEL_ID}
      aria-labelledby={`${ids}-titulo`}
      onKeyDown={e => { if (e.key === 'Escape') { e.stopPropagation(); close(); } }}
      {...(touch ? { 'data-bottom-ui': true } : {})}
      className={`filter-panel touch-area pop-in absolute bg-surface p-4 flex flex-col ${
        touch
          ? 'inset-x-2 sm:left-auto sm:w-96 rounded-3xl z-[51] max-h-[min(34rem,calc(100%-6.5rem))]'
          : 'top-16 right-4 sm:right-6 w-84 max-w-[calc(100%-2rem)] rounded-3xl z-40 max-h-[min(32rem,calc(100%-5rem))]'
      }`}
      style={touch ? { bottom: 'calc(80px + max(8px, env(safe-area-inset-bottom)))' } : undefined}
    >
      <div className="panel-header flex items-center justify-between pb-2 border-b border-soft shrink-0">
        <div className="flex items-center gap-2">
          <Filter size={18} className="text-accent-ink" aria-hidden />
          <h2 id={`${ids}-titulo`} className="font-extrabold text-base text-ink">Filtros y Tiempo</h2>
        </div>
        <button
          type="button"
          onClick={close}
          aria-label="Cerrar filtros"
          className="w-11 h-11 -my-1 -mr-2 flex items-center justify-center text-ink hover:bg-(--hover-strong) rounded-xl active:translate-y-px cursor-pointer"
        >
          <X size={18} />
        </button>
      </div>

      <div className="grid grid-cols-2 gap-1 p-1 bg-(--panel-strong) rounded-2xl mt-3 shrink-0">
        <button type="button" onClick={() => setTab('relations')} aria-pressed={tab === 'relations'} className={tabClass(tab === 'relations')}>
          Relaciones {filterOn ? `(${selected.length})` : ''}
        </button>
        <button type="button" onClick={() => setTab('advanced')} aria-pressed={tab === 'advanced'} className={tabClass(tab === 'advanced')}>
          <SlidersHorizontal size={14} aria-hidden /> Avanzado {advCount > 0 ? `(${advCount})` : ''}
        </button>
      </div>

      {/* El margen negativo deja sitio al aro de foco, que el desplazamiento recortaría */}
      <div className="flex-1 min-h-0 overflow-y-auto overscroll-contain -mx-2 px-2 py-3">
        {tab === 'relations' ? (
          <>
            <div className="flex items-center gap-2 pb-3">
              <button
                type="button"
                onClick={() => selectAllFilterCategories(allCategoryNames)}
                className="console-tile flex-1 min-h-10 px-2 text-xs font-bold text-ink cursor-pointer"
              >
                Seleccionar todo
              </button>
              <button
                type="button"
                onClick={deselectAllFilterCategories}
                className="console-tile flex-1 min-h-10 px-2 text-xs font-bold text-ink cursor-pointer"
              >
                Deseleccionar todo
              </button>
            </div>

            <div className="space-y-1.5">
              {categoryStats.map(cat => {
                const isSelected = selected.includes(cat.name);
                return (
                  <button
                    key={cat.name}
                    type="button"
                    onClick={() => toggleFilterCategory(cat.name)}
                    aria-pressed={isSelected}
                    className={`w-full ${rowHeight} flex items-center justify-between gap-2 px-3 py-1.5 rounded-xl text-sm font-bold text-ink text-left cursor-pointer border ${
                      isSelected ? 'bg-(--selected) border-(--accent-ink)' : 'border-transparent hover:bg-(--hover)'
                    }`}
                  >
                    <span className="flex items-center gap-2.5 min-w-0">
                      <span
                        className={`check-box w-5 h-5 shrink-0 rounded-md flex items-center justify-center border ${
                          isSelected ? 'bg-(--accent-ink) border-(--accent-ink) text-(--on-accent)' : 'border-(--field-line) bg-(--panel)'
                        }`}
                      >
                        {isSelected && <Check size={14} strokeWidth={3} aria-hidden />}
                      </span>
                      <span className="w-2.5 h-2.5 shrink-0 rounded-full" style={{ backgroundColor: cat.color }} />
                      <span>{cat.name}</span>
                    </span>
                    <span className="text-xs text-muted">{cat.count}</span>
                  </button>
                );
              })}
            </div>
          </>
        ) : (
          <div className="space-y-3">
            <div className="space-y-1">
              <label htmlFor={`${ids}-genero`} className={FIELD_LABEL}>Género</label>
              <select id={`${ids}-genero`} value={adv.gender} onChange={e => setAdv({ gender: e.target.value })} className={FIELD}>
                <option value="">Todos los géneros</option>
                <option value="Mujer">Mujer</option>
                <option value="Hombre">Hombre</option>
                <option value="No binario">No binario</option>
                <option value="Fluido">Fluido</option>
                <option value="Otro">Otro</option>
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor={`${ids}-grupo`} className={FIELD_LABEL}>Grupo</label>
              <select id={`${ids}-grupo`} value={adv.clusterId} onChange={e => setAdv({ clusterId: e.target.value })} className={FIELD}>
                <option value="">Todos los grupos</option>
                {clusters.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.data.semanticLabel || 'Grupo sin nombre'}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label htmlFor={`${ids}-tipo`} className={FIELD_LABEL}>Tipo de elemento</label>
              <select
                id={`${ids}-tipo`}
                value={adv.nodeType}
                onChange={e => setAdv({ nodeType: e.target.value as AdvancedFilterCriteria['nodeType'] })}
                className={FIELD}
              >
                <option value="">Todos</option>
                <option value="individual">Solo Personas</option>
                <option value="cluster">Solo Grupos</option>
                <option value="textAnnotation">Solo Textos</option>
                <option value="imageAnnotation">Solo Imágenes</option>
                <option value="arrowAnnotation">Solo Flechas</option>
              </select>
            </div>

            <div>
              {CHECKS.map(({ key, label }) => (
                <label key={key} className={`flex items-center gap-2.5 ${touch ? 'min-h-11' : 'min-h-9'} cursor-pointer text-sm font-semibold text-ink`}>
                  <input
                    type="checkbox"
                    checked={adv[key]}
                    onChange={e => setAdv({ [key]: e.target.checked })}
                    className="w-5 h-5 shrink-0 accent-(--accent-ink)"
                  />
                  {label}
                </label>
              ))}
            </div>

            {/* Gestión temporal / Línea de tiempo */}
            <div className="border-t border-soft pt-3 space-y-1.5">
              <label htmlFor={`${ids}-tiempo`} className={`${CARD_TITLE} flex items-center gap-1.5`}>
                <Calendar size={14} className="text-accent-ink" aria-hidden /> Modo Temporal
              </label>
              <select
                id={`${ids}-tiempo`}
                value={adv.temporalMode}
                onChange={e => setAdv({ temporalMode: e.target.value as AdvancedFilterCriteria['temporalMode'] })}
                className={FIELD}
              >
                <option value="all">Todas las relaciones</option>
                <option value="active">Solo vigentes hoy</option>
                <option value="historical">Solo caducadas / históricas</option>
                <option value="atDate">Ver grafo en fecha...</option>
              </select>
              {adv.temporalMode === 'atDate' && (
                <input
                  type="date"
                  aria-label="Fecha en la que ver el grafo"
                  value={adv.atDate || DEFAULT_ADVANCED_FILTERS.atDate}
                  onChange={e => setAdv({ atDate: e.target.value })}
                  className={FIELD}
                />
              )}
            </div>
          </div>
        )}
      </div>

      <div className="pt-2 border-t border-soft flex items-center justify-between min-h-11 shrink-0">
        <span role="status" className="text-xs text-muted font-semibold">
          {total === 0 ? 'Mostrando todo' : `${total} ${total === 1 ? 'filtro en uso' : 'filtros en uso'}`}
        </span>
        {(filterOn || total > 0) && (
          <button
            type="button"
            onClick={() => {
              // El botón desaparece al restablecer: el foco se queda en el panel
              document.getElementById(FILTER_PANEL_ID)?.querySelector('button')?.focus();
              clearFilterCategories();
              resetAdv();
            }}
            className="min-h-9 px-2 rounded-lg text-xs font-extrabold text-accent-ink hover:underline cursor-pointer"
          >
            Restablecer todo
          </button>
        )}
      </div>
    </section>
  );
};

export default memo(FilterPanel);
