import type { EdgeModel, NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { CollapsibleNote } from './CollapsibleNote';

interface NotesSectionProps {
  entity: NodeModel | EdgeModel;
  isEdge: boolean;
}

export function NotesSection({ entity, isEdge }: NotesSectionProps) {
  const updateNodeNotes = useStore(s => s.updateNodeNotes);
  const updateEdgeNotes = useStore(s => s.updateEdgeNotes);

  const notes = isEdge
    ? (entity as EdgeModel).data?.contextualNotes || ''
    : (entity as NodeModel).data?.historicalNotes || '';

  return (
    <CollapsibleNote
      title="Notas Generales / Histórico"
      value={notes}
      onChange={text => (isEdge ? updateEdgeNotes : updateNodeNotes)(entity.id, text)}
      placeholder="Añade detalles históricos adicionales, referencias o comentarios..."
      mono
    />
  );
}
