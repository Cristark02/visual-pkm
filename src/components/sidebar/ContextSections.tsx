import type { NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { CollapsibleNote } from './CollapsibleNote';

interface ContextSectionsProps {
  node: NodeModel;
}

export function ContextSections({ node }: ContextSectionsProps) {
  const updateNodeData = useStore(s => s.updateNodeData);

  return (
    <>
      <CollapsibleNote
        title="Contexto Personal (¿Qué hay de su vida?)"
        value={node.data?.personalContext || ''}
        onChange={personalContext => updateNodeData(node.id, { personalContext })}
        placeholder="¿A qué se dedica? Momento vital actual, intereses, cambios recientes, datos personales..."
      />
      <CollapsibleNote
        title="Contexto Relacional (¿Cómo nos conocimos?)"
        value={node.data?.relationalContext || ''}
        onChange={relationalContext => updateNodeData(node.id, { relationalContext })}
        placeholder="¿Cómo y cuándo os conocisteis? Hitos compartidos, anécdotas, evolución del vínculo..."
      />
    </>
  );
}
