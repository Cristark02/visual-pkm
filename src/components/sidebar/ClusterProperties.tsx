import { useMemo } from 'react';
import { Users, Lock, Unlock, Unlink } from 'lucide-react';
import type { NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';
import { CARD, CARD_TITLE, FIELD, FIELD_LABEL } from '../../theme/classes';

interface ClusterPropertiesProps {
  node: NodeModel;
}

export function ClusterProperties({ node }: ClusterPropertiesProps) {
  const nodes = useStore(s => s.nodes);
  const updateNodeData = useStore(s => s.updateNodeData);
  const dissolveCluster = useStore(s => s.dissolveCluster);

  const clusterMembers = useMemo(() => {
    return nodes.filter(n => n.type === 'individual' && n.data.clusterIds?.includes(node.id));
  }, [nodes, node.id]);

  const handleSelectMembers = () => {
    const memberIds = clusterMembers.map(m => m.id);
    if (memberIds.length === 0) return;
    useUI.getState().setSelectedIds(memberIds);
    useUI.getState().showToast(`${memberIds.length} miembros seleccionados`, false);
  };

  const handleRemoveMember = (member: NodeModel) => {
    const nextIds = (member.data.clusterIds || []).filter(c => c !== node.id);
    updateNodeData(member.id, { clusterIds: nextIds });
  };

  return (
    <div className={CARD}>
      <h3 className={CARD_TITLE}>Propiedades del Grupo</h3>
      <input
        type="text"
        value={node.data.semanticLabel || ''}
        onChange={e => updateNodeData(node.id, { semanticLabel: e.target.value })}
        placeholder="Nombre del Grupo"
        aria-label="Nombre del grupo"
        className={FIELD}
      />

      <label className="flex items-center gap-2 cursor-pointer min-h-11 px-2.5 py-2 rounded-xl border border-soft hover:bg-(--hover)">
        <input
          type="checkbox"
          checked={node.data.isChainLinked || false}
          onChange={e => updateNodeData(node.id, { isChainLinked: e.target.checked })}
          className="w-5 h-5 shrink-0 accent-(--accent-ink)"
        />
        {node.data.isChainLinked ? (
          <Lock size={16} className="text-accent-ink shrink-0" aria-hidden />
        ) : (
          <Unlock size={16} className="text-muted shrink-0" aria-hidden />
        )}
        <span className="text-sm font-bold text-ink">
          Vincular arrastre (candado)
        </span>
      </label>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className={FIELD_LABEL}>Miembros ({clusterMembers.length})</span>
          {clusterMembers.length > 0 && (
            <button
              type="button"
              onClick={handleSelectMembers}
              className="flex items-center gap-1 min-h-8 px-1 rounded-lg text-xs font-extrabold whitespace-nowrap text-accent-ink hover:underline cursor-pointer"
            >
              <Users size={14} aria-hidden /> Seleccionar todos
            </button>
          )}
        </div>

        <div className="border border-soft rounded-xl p-2.5 max-h-44 overflow-y-auto text-sm">
          {clusterMembers.length > 0 ? (
            <ul className="space-y-1.5">
              {clusterMembers.map(member => {
                const mId = member.data.identity;
                const mName = mId?.alias || [mId?.givenName, mId?.familyName].filter(Boolean).join(' ') || 'Desconocido';
                return (
                  <li key={member.id} className="font-medium text-ink flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-2.5 h-2.5 rounded-full shrink-0 border border-soft"
                        style={{ backgroundColor: member.data.color || 'var(--minimap-node)' }}
                      />
                      <span className="truncate">{mName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member)}
                      className="min-h-8 px-2 text-xs font-bold text-ink rounded-lg hover:bg-(--hover-strong) shrink-0 cursor-pointer"
                      aria-label={`Quitar a ${mName} del grupo`}
                    >
                      Quitar
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-muted text-center py-1">No hay miembros en este grupo.</p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => dissolveCluster(node.id)}
        className="console-tile w-full min-h-10 flex items-center justify-center gap-1.5 px-3 text-xs font-bold text-ink cursor-pointer"
      >
        <Unlink size={16} aria-hidden /> Disolver grupo (mantiene personas)
      </button>
    </div>
  );
}
