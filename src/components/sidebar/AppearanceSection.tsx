import { X } from 'lucide-react';
import type { NodeModel } from '../../types/store';
import { useStore } from '../../store/useStore';
import { NODE_ACCENT_COLORS } from '../editor/constants';

interface AppearanceSectionProps {
  node: NodeModel;
  isIndividual: boolean;
}

export function AppearanceSection({ node, isIndividual }: AppearanceSectionProps) {
  const updateNodeData = useStore(s => s.updateNodeData);

  return (
    <div className="space-y-3 bg-orange-50/35 p-4 rounded-2xl border border-orange-200/60 shrink-0">
      <span className="text-[11px] font-extrabold text-[#3b2418] uppercase tracking-wider block">
        Apariencia
      </span>

      <select
        value={node.data.biographicalAttributes?.shape || (isIndividual ? 'circle' : 'square')}
        onChange={e =>
          updateNodeData(node.id, {
            biographicalAttributes: { ...node.data.biographicalAttributes, shape: e.target.value },
          })
        }
        className="w-full px-3 py-2 text-sm bg-white border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
      >
        <option value="circle">Forma: Círculo/Óvalo</option>
        <option value="square">Forma: Rectángulo/Cuadrado</option>
        <option value="star">Forma: Estrella</option>
        <option value="heart">Forma: Corazón</option>
        <option value="hexagon">Forma: Hexágono</option>
        <option value="diamond">Forma: Rombo</option>
        <option value="triangle">Forma: Triángulo</option>
        <option value="pentagon">Forma: Pentágono</option>
        <option value="octagon">Forma: Octágono</option>
        <option value="shield">Forma: Escudo</option>
      </select>

      {isIndividual && (
        <select
          value={node.data.biographicalAttributes?.gender || ''}
          onChange={e =>
            updateNodeData(node.id, {
              biographicalAttributes: { ...node.data.biographicalAttributes, gender: e.target.value },
            })
          }
          className="w-full px-3 py-2 text-sm bg-white border border-orange-200/80 rounded-xl focus:ring-2 focus:ring-orange-400 outline-none transition-all shadow-xs text-[#3b2418]"
        >
          <option value="">Género: No especificado</option>
          <option value="Mujer">Mujer</option>
          <option value="Hombre">Hombre</option>
          <option value="No binario">No binario</option>
          <option value="Fluido">Fluido</option>
          <option value="Otro">Otro</option>
          <option value="Prefiero no decirlo">Prefiero no decirlo</option>
        </select>
      )}

      <div className="space-y-1.5">
        <label className="text-[10px] font-bold text-[#8b6f5c] uppercase tracking-wider">
          Color de Destaque
        </label>
        <div className="flex flex-wrap gap-2">
          {NODE_ACCENT_COLORS.map(color => (
            <button
              key={color}
              type="button"
              onClick={() => updateNodeData(node.id, { color })}
              aria-label={`Color ${color}`}
              className={`w-6 h-6 rounded-full border-2 transition-transform cursor-pointer ${
                node.data.color === color ? 'border-[#3b2418] scale-125' : 'border-transparent hover:scale-110'
              }`}
              style={{ backgroundColor: color }}
            />
          ))}
          <button
            type="button"
            onClick={() => updateNodeData(node.id, { color: undefined })}
            className={`w-6 h-6 rounded-full border-2 border-orange-200 flex items-center justify-center transition-transform hover:scale-110 cursor-pointer ${
              !node.data.color ? 'border-[#3b2418] scale-125 bg-white' : 'bg-white'
            }`}
            title="Sin color"
            aria-label="Sin color"
          >
            <X size={12} className="text-[#8b6f5c]" />
          </button>
        </div>
      </div>
    </div>
  );
}
