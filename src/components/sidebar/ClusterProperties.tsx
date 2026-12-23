import { useMemo } from 'react';
import { Users, Lock, Unlock, Unlink } from 'lucide-react';
import type { NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { useUI } from '../../store/useUI';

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
    <div className="bg-orange-50/55 border border-orange-200/70 rounded-2xl p-4 space-y-3 shrink-0 shadow-xs">
      <span className="text-[11px] font-extrabold text-orange-700 uppercase tracking-wider block">
        Propiedades del Grupo
      </span>
      <input
        type="text"
        value={node.data.semanticLabel || ''}
        onChange={e => updateNodeData(node.id, { semanticLabel: e.target.value })}
        placeholder="Nombre del Grupo"
        className="w-full px-3 py-2 text-sm bg-white/95 border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
      />

      <label className="flex items-center gap-2 cursor-pointer bg-white p-2.5 rounded-xl border border-orange-200/70 shadow-xs hover:bg-orange-50/40 transition-colors">
        <input
          type="checkbox"
          checked={node.data.isChainLinked || false}
          onChange={e => updateNodeData(node.id, { isChainLinked: e.target.checked })}
          className="w-4 h-4 accent-orange-500 rounded border-gray-300"
        />
        {node.data.isChainLinked ? (
          <Lock size={14} className="text-orange-600" />
        ) : (
          <Unlock size={14} className="text-[#8b6f5c]" />
        )}
        <span className="text-xs font-bold text-[#3b2418] uppercase tracking-wider">
          Vincular Arrastre (Candado)
        </span>
      </label>

      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-[10px] font-bold text-[#8b6f5c] uppercase tracking-wider">
            Miembros ({clusterMembers.length})
          </label>
          {clusterMembers.length > 0 && (
            <button
              type="button"
              onClick={handleSelectMembers}
              className="flex items-center gap-1 text-[10px] font-extrabold text-orange-700 hover:underline cursor-pointer"
            >
              <Users size={11} /> Seleccionar miembros
            </button>
          )}
        </div>

        <div className="bg-white/95 border border-orange-200/70 rounded-xl p-2.5 max-h-36 overflow-y-auto shadow-inner text-xs">
          {clusterMembers.length > 0 ? (
            <ul className="space-y-1.5">
              {clusterMembers.map(member => {
                const mId = member.data.identity;
                const mName = mId?.alias || [mId?.givenName, mId?.familyName].filter(Boolean).join(' ') || 'Desconocido';
                return (
                  <li key={member.id} className="font-medium text-[#3b2418] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div
                        className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs"
                        style={{ backgroundColor: member.data.color || '#f97316' }}
                      />
                      <span className="truncate">{mName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveMember(member)}
                      className="text-[10px] font-bold text-[#8b6f5c] hover:text-red-600 px-1.5 py-0.5 rounded hover:bg-red-50 transition-colors shrink-0 cursor-pointer"
                      title="Quitar del grupo"
                    >
                      Quitar
                    </button>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="text-[#8b6f5c] italic text-center py-1">No hay miembros en este grupo.</p>
          )}
        </div>
      </div>

      <button
        type="button"
        onClick={() => dissolveCluster(node.id)}
        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold text-[#8b6f5c] hover:text-red-600 bg-white hover:bg-red-50 border border-orange-200/70 rounded-xl transition-colors cursor-pointer"
      >
        <Unlink size={13} /> Disolver grupo (mantiene personas)
      </button>
    </div>
  );
}
