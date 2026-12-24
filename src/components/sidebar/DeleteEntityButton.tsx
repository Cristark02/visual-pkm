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
    <div className="p-4 border-t border-soft shrink-0">
      <button
        type="button"
        onClick={() => {
          if (window.confirm(`¿Estás seguro de que deseas eliminar este ${typeName}?`)) {
            if (isEdge) useStore.getState().removeEdge(entityId);
            else useStore.getState().removeNode(entityId);
          }
        }}
        title={`Eliminar ${label} (Supr)`}
        className="console-tile w-full min-h-11 flex items-center justify-center gap-2 px-4 text-sm font-bold text-danger cursor-pointer"
      >
        <Trash2 size={16} aria-hidden /> Eliminar {label}
      </button>
    </div>
  );
}
