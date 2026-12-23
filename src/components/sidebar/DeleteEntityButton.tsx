import { Trash2 } from 'lucide-react';
import { useStore } from '../../store/useStore';

interface DeleteEntityButtonProps {
  entityId: string;
  isEdge: boolean;
  isCluster: boolean;
  isIndividual: boolean;
}

export function DeleteEntityButton({ entityId, isEdge, isCluster, isIndividual }: DeleteEntityButtonProps) {
  const label = isEdge ? 'Vínculo' : isCluster ? 'Grupo' : isIndividual ? 'Persona' : 'Elemento';
  const typeName = isEdge ? 'vínculo' : isCluster ? 'grupo' : isIndividual ? 'persona' : 'elemento';

  return (
    <div className="p-4 border-t border-[rgba(133,88,47,0.16)] bg-orange-50/50 shrink-0">
      <button
        type="button"
        onClick={() => {
          if (window.confirm(`¿Estás seguro de que deseas eliminar este ${typeName}?`)) {
            if (isEdge) useStore.getState().removeEdge(entityId);
            else useStore.getState().removeNode(entityId);
          }
        }}
        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-red-600 bg-white hover:bg-red-50 border border-red-200 hover:border-red-300 rounded-xl transition-all cursor-pointer shadow-xs active:scale-95"
      >
        <Trash2 size={16} /> Eliminar {label}
      </button>
    </div>
  );
}
