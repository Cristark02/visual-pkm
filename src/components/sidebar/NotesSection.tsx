import { useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import type { EdgeModel, NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';

interface NotesSectionProps {
  entity: NodeModel | EdgeModel;
  isEdge: boolean;
}

export function NotesSection({ entity, isEdge }: NotesSectionProps) {
  const updateNodeNotes = useStore(s => s.updateNodeNotes);
  const updateEdgeNotes = useStore(s => s.updateEdgeNotes);
  const [isOpen, setIsOpen] = useState(false);

  const notes = isEdge
    ? (entity as EdgeModel).data?.contextualNotes || ''
    : (entity as NodeModel).data?.historicalNotes || '';

  return (
    <div className="border border-orange-200/70 rounded-2xl overflow-hidden bg-white/95 shadow-xs shrink-0">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex items-center justify-between w-full p-3.5 text-xs font-bold text-[#3b2418] uppercase tracking-wider hover:bg-orange-50/50 transition-colors cursor-pointer"
      >
        <span>Notas Generales / Histórico</span>
        {isOpen ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
      </button>
      {isOpen && (
        <div className="p-3 border-t border-orange-100">
          <textarea
            value={notes}
            onChange={e => {
              if (isEdge) updateEdgeNotes(entity.id, e.target.value);
              else updateNodeNotes(entity.id, e.target.value);
            }}
            rows={4}
            className="w-full p-3 bg-orange-50/25 border border-orange-200/80 rounded-xl text-sm text-[#3b2418] focus:outline-none focus:ring-2 focus:ring-orange-400 resize-none transition-all font-mono"
            placeholder="Añade detalles históricos adicionales, referencias o comentarios..."
          />
        </div>
      )}
    </div>
  );
}
