import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';

interface ContextSectionsProps {
  node: NodeModel;
}

export function ContextSections({ node }: ContextSectionsProps) {
  const updateNodeData = useStore(s => s.updateNodeData);
  const [isPersonalOpen, setIsPersonalOpen] = useState(false);
  const [isRelationalOpen, setIsRelationalOpen] = useState(false);

  return (
    <>
      <div className="border border-orange-200/70 rounded-2xl overflow-hidden bg-white/95 shadow-xs shrink-0">
        <button
          type="button"
          onClick={() => setIsPersonalOpen(!isPersonalOpen)}
          aria-expanded={isPersonalOpen}
          className="flex items-center justify-between w-full p-3.5 text-xs font-bold text-[#3b2418] uppercase tracking-wider hover:bg-orange-50/50 transition-colors cursor-pointer"
        >
          <span>Contexto Personal (¿Qué hay de su vida?)</span>
          {isPersonalOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        {isPersonalOpen && (
          <div className="p-3 border-t border-orange-100">
            <textarea
              value={node.data?.personalContext || ''}
              onChange={e => updateNodeData(node.id, { personalContext: e.target.value })}
              rows={4}
              className="w-full p-3 bg-orange-50/25 border border-orange-200/80 rounded-xl text-sm text-[#3b2418] focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none transition-all"
              placeholder="¿A qué se dedica? Momento vital actual, intereses, cambios recientes, datos personales..."
            />
          </div>
        )}
      </div>

      <div className="border border-orange-200/70 rounded-2xl overflow-hidden bg-white/95 shadow-xs shrink-0">
        <button
          type="button"
          onClick={() => setIsRelationalOpen(!isRelationalOpen)}
          aria-expanded={isRelationalOpen}
          className="flex items-center justify-between w-full p-3.5 text-xs font-bold text-[#3b2418] uppercase tracking-wider hover:bg-orange-50/50 transition-colors cursor-pointer"
        >
          <span>Contexto Relacional (¿Cómo nos conocimos?)</span>
          {isRelationalOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
        </button>
        {isRelationalOpen && (
          <div className="p-3 border-t border-orange-100">
            <textarea
              value={node.data?.relationalContext || ''}
              onChange={e => updateNodeData(node.id, { relationalContext: e.target.value })}
              rows={4}
              className="w-full p-3 bg-orange-50/25 border border-orange-200/80 rounded-xl text-sm text-[#3b2418] focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none transition-all"
              placeholder="¿Cómo y cuándo os conocisteis? Hitos compartidos, anécdotas, evolución del vínculo..."
            />
          </div>
        )}
      </div>
    </>
  );
}
