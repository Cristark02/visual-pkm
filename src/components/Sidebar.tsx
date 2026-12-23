import { useMemo } from 'react';
import { useStore } from '../store/useStore';
import type { EdgeModel, NodeModel } from '../types/store';
import { EntityHeader } from './sidebar/EntityHeader';
import { PersonProperties } from './sidebar/PersonProperties';
import { ClusterProperties } from './sidebar/ClusterProperties';
import { EdgeProperties } from './sidebar/EdgeProperties';
import { AppearanceSection } from './sidebar/AppearanceSection';
import { ContextSections } from './sidebar/ContextSections';
import { NotesSection } from './sidebar/NotesSection';
import { DeleteEntityButton } from './sidebar/DeleteEntityButton';

export default function Sidebar() {
  const selectedEntityId = useStore(s => s.selectedEntityId);
  const selectedEntityType = useStore(s => s.selectedEntityType);
  const setSelectedEntity = useStore(s => s.setSelectedEntity);
  const nodes = useStore(s => s.nodes);
  const edges = useStore(s => s.edges);

  const entity = useMemo(() => {
    if (selectedEntityType === 'node') return nodes.find(n => n.id === selectedEntityId) ?? null;
    if (selectedEntityType === 'edge') return edges.find(e => e.id === selectedEntityId) ?? null;
    return null;
  }, [selectedEntityId, selectedEntityType, nodes, edges]);

  if (!entity) return null;

  const isNode = selectedEntityType === 'node';
  const node = isNode ? (entity as NodeModel) : null;
  const edge = !isNode ? (entity as EdgeModel) : null;
  const isIndividual = node?.type === 'individual';
  const isCluster = node?.type === 'cluster';
  const isEdge = !!edge;

  const title = node
    ? node.data.identity?.alias ||
      [node.data.identity?.givenName, node.data.identity?.familyName].filter(Boolean).join(' ') ||
      node.data.semanticLabel ||
      'Elemento'
    : edge?.semanticRelationshipType || 'Unión';

  const subtitle = isEdge ? 'Vínculo' : isIndividual ? 'Persona' : isCluster ? 'Grupo' : 'Anotación';

  return (
    <div className="sidebar-panel h-full w-full bg-surface backdrop-blur-xl flex flex-col transform transition-all duration-300">
      <EntityHeader
        title={title}
        subtitle={subtitle}
        onClose={() => setSelectedEntity(null, null)}
      />

      <div className="flex-1 overflow-y-auto overscroll-contain touch-pan-y flex flex-col p-4 sm:p-5 space-y-4">
        {isIndividual && node && <PersonProperties node={node} />}
        {isCluster && node && <ClusterProperties node={node} />}
        {(isIndividual || isCluster) && node && (
          <AppearanceSection node={node} isIndividual={isIndividual} />
        )}
        {isEdge && edge && <EdgeProperties edge={edge} />}
        {isIndividual && node && <ContextSections node={node} />}
        <NotesSection entity={entity} isEdge={isEdge} />
      </div>

      <DeleteEntityButton
        entityId={entity.id}
        isEdge={isEdge}
        isCluster={isCluster}
        isIndividual={isIndividual}
      />
    </div>
  );
}
