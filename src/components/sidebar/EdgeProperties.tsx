import { useState } from 'react';
import { Search, ArrowRight, ArrowLeft, ArrowLeftRight, Calendar } from 'lucide-react';
import type { EdgeModel } from '../../types/store';
import { DEFAULT_TAXONOMY, getTaxonomyRelation } from '../../config/taxonomy';
import { useStore } from '../../store/useStore';

const LinePreview = ({ id }: { id: string }) => {
  const tax = getTaxonomyRelation(id);
  return (
    <svg width="40" height="10" className="mx-2 shrink-0">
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

  const taxRule = getTaxonomyRelation(edge.semanticRelationshipType);
  const storedDir = edge.data?.arrowDirection;
  const currentDir = !storedDir || storedDir === 'none' ? 'forward' : storedDir;
  const startDate = edge.data?.temporalBounds?.startDate || '';
  const endDate = edge.data?.temporalBounds?.endDate || '';

  return (
    <div className="space-y-4 shrink-0">
      {taxRule.arrow && (
        <div className="bg-orange-50/55 border border-orange-200/70 rounded-2xl p-4 space-y-2">
          <label className="text-[11px] font-extrabold text-orange-700 uppercase tracking-wider block">
            Sentido de la Flecha
          </label>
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
                  className={`flex items-center justify-center gap-1.5 px-2 py-2 rounded-xl text-xs font-bold border transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-orange-500 text-white border-orange-600 shadow-sm'
                      : 'bg-white text-[#3b2418] border-orange-200/70 hover:bg-orange-50'
                  }`}
                >
                  <Icon size={14} />
                  <span className="truncate">{opt.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Curvatura en lienzo */}
      <div className="bg-orange-50/35 border border-orange-200/60 rounded-2xl p-4 flex items-center justify-between gap-3">
        <p className="text-[11px] text-[#8b6f5c] leading-snug">
          Arrastra los <span className="font-bold text-orange-600">dos puntos</span> de la línea en el lienzo para doblarla a tu gusto.
        </p>
        <button
          type="button"
          disabled={!(edge.data?.curvature || edge.data?.controlPoints)}
          onClick={() =>
            updateEdgeData(edge.id, {
              data: { ...edge.data, curvature: 0, controlPoints: undefined },
            })
          }
          className="shrink-0 text-[11px] font-bold px-2.5 py-1.5 rounded-lg border border-orange-200 bg-white text-[#3b2418] hover:text-orange-600 hover:border-orange-300 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
        >
          Enderezar
        </button>
      </div>

      {/* Gestión Temporal */}
      <div className="bg-orange-50/35 border border-orange-200/60 rounded-2xl p-4 space-y-2.5">
        <div className="flex items-center gap-1.5 text-[11px] font-extrabold text-[#3b2418] uppercase tracking-wider">
          <Calendar size={13} className="text-orange-500" />
          Vigencia Temporal
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <label className="text-[10px] font-bold text-[#8b6f5c] uppercase block mb-1">Inicio</label>
            <input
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
              className="w-full px-2 py-1.5 text-xs bg-white border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none"
            />
          </div>
          <div>
            <label className="text-[10px] font-bold text-[#8b6f5c] uppercase block mb-1">Fin (opcional)</label>
            <input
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
              className="w-full px-2 py-1.5 text-xs bg-white border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none"
            />
          </div>
        </div>
        {endDate && (
          <p className="text-[10px] font-semibold text-amber-700">
            Si la fecha de fin es pasada, el vínculo se mostrará con trazo discontinuo histórico.
          </p>
        )}
      </div>

      {/* Tipo de Relación */}
      <div className="space-y-2">
        <label className="text-xs font-bold text-[#8b6f5c] uppercase tracking-wider block">
          Tipo de Relación
        </label>
        <div className="relative">
          <Search size={14} className="absolute left-3 top-2.5 text-[#8b6f5c]" />
          <input
            type="text"
            placeholder="Buscar relación..."
            value={searchTerm}
            onChange={e => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-4 py-2 text-sm bg-white border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
          />
        </div>

        <div className="h-52 overflow-y-auto bg-white border border-orange-200/70 rounded-xl shadow-inner touch-pan-y">
          {DEFAULT_TAXONOMY.map(cat => {
            const filtered = cat.relationships.filter(r =>
              r.id.toLowerCase().includes(searchTerm.toLowerCase())
            );
            if (filtered.length === 0) return null;

            return (
              <div key={cat.name} className="border-b border-orange-100/70 last:border-0">
                <div className="px-3 py-1.5 bg-orange-50/70 text-[10px] font-extrabold text-[#8b6f5c] uppercase tracking-wider sticky top-0 z-10 backdrop-blur-sm">
                  {cat.name}
                </div>
                {filtered.map(rel => (
                  <div
                    key={rel.id}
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
                    className={`flex items-center px-3 py-2 cursor-pointer hover:bg-orange-50 transition-colors text-sm ${
                      edge.semanticRelationshipType === rel.id
                        ? 'bg-orange-100/70 font-bold text-orange-800'
                        : 'text-[#3b2418]'
                    }`}
                  >
                    <LinePreview id={rel.id} />
                    <span className="truncate">{rel.id}</span>
                  </div>
                ))}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
