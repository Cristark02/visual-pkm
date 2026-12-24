import { useId, useState } from 'react';
import { Search, ArrowRight, ArrowLeft, ArrowLeftRight, Calendar, Check } from 'lucide-react';
import type { EdgeModel } from '../../types/store';
import { DEFAULT_TAXONOMY, getTaxonomyRelation } from '../../config/taxonomy';
import { useStore } from '../../store/useStore';
import { CARD, CARD_TITLE, FIELD, FIELD_LABEL } from '../../theme/classes';

const LinePreview = ({ id }: { id: string }) => {
  const tax = getTaxonomyRelation(id);
  return (
    <svg width="40" height="10" className="mx-2 shrink-0" aria-hidden>
      <line
        x1="0"
        y1="5"
        x2="30"
        y2="5"
        stroke={tax.color}
        strokeWidth={tax.width}
        strokeDasharray={tax.dashed ? '3 3' : 'none'}
      />
      {tax.arrow && <polygon points="30,1 40,5 30,9" fill={tax.color} />}
    </svg>
  );
};

interface EdgePropertiesProps {
  edge: EdgeModel;
}

export function EdgeProperties({ edge }: EdgePropertiesProps) {
  const updateEdgeData = useStore(s => s.updateEdgeData);
  const [searchTerm, setSearchTerm] = useState('');
  const ids = useId();

  const taxRule = getTaxonomyRelation(edge.semanticRelationshipType);
  const storedDir = edge.data?.arrowDirection;
  const currentDir = !storedDir || storedDir === 'none' ? 'forward' : storedDir;
  const startDate = edge.data?.temporalBounds?.startDate || '';
  const endDate = edge.data?.temporalBounds?.endDate || '';

  return (
    <div className="space-y-4 shrink-0">
      {taxRule.arrow && (
        <div role="group" aria-labelledby={`${ids}-sentido`} className={CARD}>
          <h3 id={`${ids}-sentido`} className={CARD_TITLE}>Sentido de la Flecha</h3>
          <div className="grid grid-cols-3 gap-2">
            {[
              { id: 'forward' as const, label: 'Hacia B', icon: ArrowRight },
              { id: 'backward' as const, label: 'Hacia A', icon: ArrowLeft },
              { id: 'mutual' as const, label: 'Ambas', icon: ArrowLeftRight },
            ].map(opt => {
              const Icon = opt.icon;
              const isSelected = currentDir === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() =>
                    updateEdgeData(edge.id, {
                      data: { ...edge.data, arrowDirection: opt.id },
                    })
                  }
                  aria-pressed={isSelected}
                  className={`min-h-12 rounded-2xl flex flex-col items-center justify-center gap-0.5 px-1 text-xs font-bold cursor-pointer ${
                    isSelected ? 'console-tile-accent' : 'console-tile text-ink'
                  }`}
                >
                  <Icon size={16} className="shrink-0" aria-hidden />
                  <span>{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Curvatura en lienzo */}
      <div className="bg-(--panel) border border-soft rounded-2xl p-4 flex items-center justify-between gap-3">
        <p className="text-xs text-muted leading-snug">
          Arrastra los <span className="font-bold text-ink">dos puntos</span> de la línea en el lienzo para doblarla a tu gusto.
        </p>
        <button
          type="button"
          disabled={!(edge.data?.curvature || edge.data?.controlPoints)}
          onClick={() =>
            updateEdgeData(edge.id, {
              data: { ...edge.data, curvature: 0, controlPoints: undefined },
            })
          }
          className="console-tile shrink-0 min-h-10 px-3 text-xs font-bold text-ink disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Enderezar
        </button>
      </div>

      {/* Gestión Temporal */}
      <div className={CARD}>
        <h3 className={`${CARD_TITLE} flex items-center gap-1.5`}>
          <Calendar size={14} className="text-accent-ink" aria-hidden />
          Vigencia Temporal
        </h3>
        <div className="grid grid-cols-1 gap-2">
          <div>
            <label htmlFor={`${ids}-inicio`} className={`${FIELD_LABEL} block mb-1`}>Inicio</label>
            <input
              id={`${ids}-inicio`}
              type="date"
              value={startDate}
              onChange={e =>
                updateEdgeData(edge.id, {
                  data: {
                    ...edge.data,
                    temporalBounds: {
                      ...edge.data?.temporalBounds,
                      startDate: e.target.value || undefined,
                    },
                  },
                })
              }
              className={FIELD}
            />
          </div>
          <div>
            <label htmlFor={`${ids}-fin`} className={`${FIELD_LABEL} block mb-1`}>Fin (opcional)</label>
            <input
              id={`${ids}-fin`}
              type="date"
              value={endDate}
              onChange={e =>
                updateEdgeData(edge.id, {
                  data: {
                    ...edge.data,
                    temporalBounds: {
                      ...edge.data?.temporalBounds,
                      endDate: e.target.value || null,
                    },
                  },
                })
              }
              className={FIELD}
            />
          </div>
        </div>
        {endDate && (
          <p className="text-xs text-muted">
            Si la fecha de fin es pasada, el vínculo se mostrará con trazo discontinuo histórico.
          </p>
        )}
      </div>

      {/* Tipo de Relación */}
      <div className="space-y-2">
        <h3 className={CARD_TITLE}>Tipo de Relación</h3>
        <div className="relative">
          <Search size={16} className="absolute left-3 inset-y-0 my-auto text-muted" aria-hidden />
          <input
            type="text"
            placeholder="Buscar relación..."
            aria-label="Buscar relación"
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className={`${FIELD} pl-9`}
          />
        </div>

        <div className="h-52 overflow-y-auto bg-(--panel) border border-soft rounded-xl touch-pan-y">
          {DEFAULT_TAXONOMY.map(cat => {
            const filtered = cat.relationships.filter(r =>
              r.id.toLowerCase().includes(searchTerm.toLowerCase())
            );
            if (filtered.length === 0) return null;

            return (
              <div key={cat.name} className="border-b border-soft last:border-0">
                <div className="px-3 py-1.5 bg-(--panel-tint) text-xs font-extrabold text-muted uppercase tracking-wider sticky top-0 z-10">
                  {cat.name}
                </div>
                {filtered.map(rel => (
                  <button
                    key={rel.id}
                    type="button"
                    aria-pressed={edge.semanticRelationshipType === rel.id}
                    onClick={() => {
                      const prevData = edge.data || {};
                      const nextData = { ...prevData };
                      if (rel.arrow) {
                        if (!nextData.arrowDirection || nextData.arrowDirection === 'none') {
                          nextData.arrowDirection = 'forward';
                        }
                      } else {
                        delete nextData.arrowDirection;
                      }
                      updateEdgeData(edge.id, { semanticRelationshipType: rel.id, data: nextData });
                    }}
                    className={`list-row w-full min-h-10 flex items-center px-3 text-left cursor-pointer text-sm text-ink scroll-mt-8 focus-inset ${
                      edge.semanticRelationshipType === rel.id
                        ? 'bg-(--selected) font-bold'
                        : 'hover:bg-(--hover)'
                    }`}
                  >
                    <LinePreview id={rel.id} />
                    <span className="truncate">{rel.id}</span>
                    {edge.semanticRelationshipType === rel.id && <Check size={16} className="ml-auto shrink-0" aria-hidden />}
                  </button>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
